"""Serialization and Deserialization engine for Museum Tree Archival Format (MTAF v1.0).

Supports:
- Lossless preservation of binary tree topologies (including left-only and right-only branches)
- Detailed metadata headers and CRC32 tamper-detection checksums
- Explicit branch tags ([ROOT], [L], [R]) and null markers (#)
- Quoted string literals with escape sequences
- Precise error diagnostics (line, column, snippet, cause)
- Non-recursive, iterative algorithms safe for deep trees (2,000+ nodes)
"""

from __future__ import annotations
from dataclasses import dataclass
from datetime import datetime, timezone
import re
from typing import Any, Dict, List, Optional, Tuple
import zlib

from museum_tree.format_spec import (
    MAGIC_HEADER,
    META_CHECKSUM,
    META_CREATED,
    META_DESCRIPTION,
    META_HEIGHT,
    META_NODES,
    SUPPORTED_VERSIONS,
    TOKEN_BRANCH_LEFT,
    TOKEN_BRANCH_RIGHT,
    TOKEN_BRANCH_ROOT,
    TOKEN_NULL,
)
from museum_tree.model import BinaryTree, TreeNode


# -----------------------------------------------------------------------------
# Custom Error Hierarchy
# -----------------------------------------------------------------------------

class TreeArchivalError(Exception):
    """Base exception for all archival, syntax, and restoration errors."""

    def __init__(
        self,
        message: str,
        line: Optional[int] = None,
        column: Optional[int] = None,
        snippet: Optional[str] = None,
    ) -> None:
        self.message = message
        self.line = line
        self.column = column
        self.snippet = snippet

        loc_str = ""
        if line is not None:
            loc_str = f" [Line {line}" + (f", Col {column}]" if column is not None else "]")
        snippet_str = f"\n  Context: {snippet}" if snippet else ""
        super().__init__(f"{message}{loc_str}{snippet_str}")


class HeaderError(TreeArchivalError):
    """Raised when the archive file header is missing, corrupt, or unsupported."""
    pass


class FormatSyntaxError(TreeArchivalError):
    """Raised when encountering unexpected tokens, unclosed strings, or malformed syntax."""
    pass


class IncompleteTreeError(TreeArchivalError):
    """Raised when the serialized data ends prematurely before all branches are closed."""
    pass


class TrailingDataError(TreeArchivalError):
    """Raised when extraneous tokens or data appear after the tree is fully closed."""
    pass


class NodeCountMismatchError(TreeArchivalError):
    """Raised when header declared node count does not match restored node count."""
    pass


class ChecksumMismatchError(TreeArchivalError):
    """Raised when payload checksum indicates data corruption or tampering."""
    pass


class BranchTagMismatchError(TreeArchivalError):
    """Raised when explicit [L] or [R] branch tags contradict the binary tree grammar."""
    pass


# -----------------------------------------------------------------------------
# Tokenizer / Lexer
# -----------------------------------------------------------------------------

@dataclass
class Token:
    type: str  # 'TAG', 'NULL', 'LABEL', 'EOF'
    value: str
    line: int
    column: int


class Lexer:
    """Lexical analyzer for MTAF streams."""

    def __init__(self, text: str) -> None:
        self.text = text
        self.length = len(text)
        self.pos = 0
        self.line = 1
        self.col = 1

    def _peek(self) -> str:
        if self.pos >= self.length:
            return ""
        return self.text[self.pos]

    def _advance(self) -> str:
        ch = self._peek()
        self.pos += 1
        if ch == "\n":
            self.line += 1
            self.col = 1
        else:
            self.col += 1
        return ch

    def _get_snippet(self, start_pos: int, length: int = 40) -> str:
        snippet = self.text[start_pos : min(self.length, start_pos + length)]
        return repr(snippet.splitlines()[0]) if snippet else "<end of input>"

    def tokenize(self) -> List[Token]:
        tokens: List[Token] = []

        while self.pos < self.length:
            ch = self._peek()

            # Skip whitespace
            if ch.isspace():
                self._advance()
                continue

            start_line = self.line
            start_col = self.col
            start_pos = self.pos

            # Single-character null token '#'
            if ch == "#":
                self._advance()
                tokens.append(Token("NULL", TOKEN_NULL, start_line, start_col))
                continue

            # Branch tag: e.g. [ROOT], [L], [R]
            if ch == "[":
                tag_buf = []
                while self.pos < self.length and self._peek() != "]":
                    tag_buf.append(self._advance())
                if self.pos >= self.length or self._peek() != "]":
                    raise FormatSyntaxError(
                        "Unclosed branch tag bracket '['",
                        line=start_line,
                        column=start_col,
                        snippet=self._get_snippet(start_pos),
                    )
                tag_buf.append(self._advance())  # Include ']'
                tag_str = "".join(tag_buf).upper()
                if tag_str not in (TOKEN_BRANCH_ROOT, TOKEN_BRANCH_LEFT, TOKEN_BRANCH_RIGHT):
                    raise FormatSyntaxError(
                        f"Unknown branch tag '{tag_str}'. Expected [ROOT], [L], or [R].",
                        line=start_line,
                        column=start_col,
                        snippet=self._get_snippet(start_pos),
                    )
                tokens.append(Token("TAG", tag_str, start_line, start_col))
                continue

            # Quoted string literal
            if ch == '"':
                self._advance()  # Skip opening quote
                buf = []
                closed = False
                while self.pos < self.length:
                    curr = self._advance()
                    if curr == '"':
                        closed = True
                        break
                    elif curr == "\\":
                        if self.pos >= self.length:
                            break
                        esc = self._advance()
                        if esc == "n":
                            buf.append("\n")
                        elif esc == "t":
                            buf.append("\t")
                        elif esc == '"':
                            buf.append('"')
                        elif esc == "\\":
                            buf.append("\\")
                        else:
                            buf.append(esc)
                    else:
                        buf.append(curr)

                if not closed:
                    raise FormatSyntaxError(
                        "Unterminated quoted string literal",
                        line=start_line,
                        column=start_col,
                        snippet=self._get_snippet(start_pos),
                    )
                tokens.append(Token("LABEL", "".join(buf), start_line, start_col))
                continue

            # Bare identifier / label (alphanumeric, underscore, dash, etc.)
            if ch.isalnum() or ch in ("_", "-", ".", ":", "@", "+"):
                buf = []
                while self.pos < self.length and (
                    self._peek().isalnum() or self._peek() in ("_", "-", ".", ":", "@", "+")
                ):
                    buf.append(self._advance())
                tokens.append(Token("LABEL", "".join(buf), start_line, start_col))
                continue

            # Unrecognized character
            raise FormatSyntaxError(
                f"Unexpected character {ch!r} in tree stream",
                line=start_line,
                column=start_col,
                snippet=self._get_snippet(start_pos),
            )

        tokens.append(Token("EOF", "<EOF>", self.line, self.col))
        return tokens


# -----------------------------------------------------------------------------
# Serializer / Deserializer Engine
# -----------------------------------------------------------------------------

class TreeSerializer:
    """Handles serialization and deserialization between BinaryTree and MTAF text."""

    @staticmethod
    def _escape_label(label: str) -> str:
        """Encodes string safely inside double quotes."""
        escaped = (
            label.replace("\\", "\\\\")
            .replace('"', '\\"')
            .replace("\n", "\\n")
            .replace("\t", "\\t")
        )
        return f'"{escaped}"'

    @staticmethod
    def compute_checksum(tokens_repr: str) -> str:
        """Computes an 8-character hex CRC32 checksum for payload integrity verification."""
        crc = zlib.crc32(tokens_repr.encode("utf-8")) & 0xFFFFFFFF
        return f"{crc:08x}"

    @classmethod
    def serialize(
        cls,
        tree: BinaryTree,
        style: str = "indented",
        include_metadata: bool = True,
        description: Optional[str] = None,
    ) -> str:
        """Serializes a BinaryTree into documented Museum Tree Archival Format (MTAF).

        Args:
            tree: BinaryTree instance to serialize.
            style: 'indented' (human-readable tree layout) or 'compact' (single-line stream).
            include_metadata: Whether to generate header comments with node count, height, checksum.
            description: Optional archival description comment.

        Returns:
            Formatted text string representing the tree archive.
        """
        # Handle empty tree
        if tree.is_empty():
            payload = f"{TOKEN_BRANCH_ROOT} {TOKEN_NULL}" if style == "indented" else f"{TOKEN_NULL}"
            lines = [MAGIC_HEADER]
            if include_metadata:
                lines.append(f"# {META_NODES}: 0")
                lines.append(f"# {META_HEIGHT}: 0")
                lines.append(f"# {META_CHECKSUM}: {cls.compute_checksum(payload)}")
                lines.append(f"# {META_CREATED}: {datetime.now(timezone.utc).isoformat()}")
                if description:
                    lines.append(f"# {META_DESCRIPTION}: {description}")
            lines.append(payload)
            return "\n".join(lines)

        # Iterative serialization using stack: stores (node, depth, branch_tag)
        # We push Right then Left so Left is processed first (Preorder)
        tokens_for_checksum: List[str] = []
        output_lines: List[str] = []

        assert tree.root is not None
        stack: List[Tuple[Optional[TreeNode], int, str]] = [(tree.root, 0, TOKEN_BRANCH_ROOT)]

        while stack:
            curr_node, depth, branch_tag = stack.pop()
            indent = "  " * depth

            if curr_node is None:
                tokens_for_checksum.append(f"{branch_tag} {TOKEN_NULL}")
                if style == "indented":
                    output_lines.append(f"{indent}{branch_tag} {TOKEN_NULL}")
                else:
                    output_lines.append(f"{branch_tag} {TOKEN_NULL}")
            else:
                escaped = cls._escape_label(curr_node.label)
                tokens_for_checksum.append(f"{branch_tag} {escaped}")
                if style == "indented":
                    output_lines.append(f"{indent}{branch_tag} {escaped}")
                else:
                    output_lines.append(f"{branch_tag} {escaped}")

                # Push Right child then Left child so Left is evaluated next
                stack.append((curr_node.right, depth + 1, TOKEN_BRANCH_RIGHT))
                stack.append((curr_node.left, depth + 1, TOKEN_BRANCH_LEFT))

        payload_repr = " ".join(tokens_for_checksum)
        checksum = cls.compute_checksum(payload_repr)

        header_lines = [MAGIC_HEADER]
        if include_metadata:
            header_lines.append(f"# {META_NODES}: {tree.size()}")
            header_lines.append(f"# {META_HEIGHT}: {tree.height()}")
            header_lines.append(f"# {META_CHECKSUM}: {checksum}")
            header_lines.append(f"# {META_CREATED}: {datetime.now(timezone.utc).isoformat()}")
            if description:
                header_lines.append(f"# {META_DESCRIPTION}: {description}")

        if style == "indented":
            full_content = "\n".join(header_lines) + "\n" + "\n".join(output_lines)
        else:
            full_content = "\n".join(header_lines) + "\n" + " ".join(output_lines)

        return full_content

    @classmethod
    def deserialize(
        cls,
        text: str,
        verify_checksum: bool = True,
        strict_branch_tags: bool = True,
    ) -> Tuple[BinaryTree, Dict[str, Any]]:
        """Restores a BinaryTree from MTAF text with thorough integrity checking.

        Args:
            text: The text content of the archive file.
            verify_checksum: If True and checksum is present in header, verifies data integrity.
            strict_branch_tags: If True, asserts [L] and [R] tags strictly match tree slots.

        Returns:
            A tuple of (restored_tree, metadata_dict).

        Raises:
            HeaderError: If magic header is missing or unrecognized.
            ChecksumMismatchError: If the payload checksum fails verification.
            NodeCountMismatchError: If the recovered node count does not match metadata.
            FormatSyntaxError: If tokens or quotes are invalid.
            IncompleteTreeError: If tree export is cut off before all branches close.
            TrailingDataError: If extra tokens follow the completed tree.
            BranchTagMismatchError: If branch annotations contradict tree structure.
        """
        lines = text.splitlines()
        if not lines:
            raise HeaderError("Archive data is empty.")

        # 1. Parse Header & Metadata
        header_index = 0
        while header_index < len(lines) and not lines[header_index].strip():
            header_index += 1

        if header_index >= len(lines):
            raise HeaderError("Archive contains no data or header.")

        first_line = lines[header_index].strip()
        if not first_line.startswith(MAGIC_HEADER):
            raise HeaderError(
                f"Missing or invalid archive magic header. Expected '{MAGIC_HEADER}', found '{first_line}'."
            )

        metadata: Dict[str, Any] = {}
        payload_lines: List[str] = []
        reading_payload = False

        for line_num, raw_line in enumerate(lines[header_index + 1 :], start=header_index + 2):
            trimmed = raw_line.strip()
            if not trimmed:
                continue

            # Check if line is a metadata comment (starts with '# ' and not a bare null token '#')
            if not reading_payload and trimmed.startswith("#") and len(trimmed) > 1 and trimmed[1].isspace():
                comment_content = trimmed[1:].strip()
                if ":" in comment_content:
                    key, val = comment_content.split(":", 1)
                    metadata[key.strip().upper()] = val.strip()
                continue

            reading_payload = True
            payload_lines.append(raw_line)

        payload_text = "\n".join(payload_lines)
        if not payload_text.strip():
            raise IncompleteTreeError("Archive payload body is empty: no tree tokens found.")

        # 2. Tokenize Payload
        lexer = Lexer(payload_text)
        tokens = lexer.tokenize()

        # 3. Iterative Tree Reconstruction
        # Stack entries: [parent_node, expected_branch ('L' or 'R')]
        # A root sentinel is used to capture the top node.
        token_idx = 0
        num_tokens = len(tokens)

        # Check for empty tree
        if num_tokens >= 2 and tokens[0].value == TOKEN_BRANCH_ROOT and tokens[1].value == TOKEN_NULL:
            token_idx = 2
            if token_idx < num_tokens and tokens[token_idx].type != "EOF":
                t = tokens[token_idx]
                raise TrailingDataError(
                    f"Unexpected trailing token {t.value!r} after empty tree closure",
                    line=t.line,
                    column=t.column,
                )
            # Check node count if declared
            if META_NODES in metadata and int(metadata[META_NODES]) != 0:
                raise NodeCountMismatchError(
                    f"Declared node count {metadata[META_NODES]} != restored node count 0."
                )
            return BinaryTree(None), metadata

        if num_tokens >= 1 and tokens[0].value == TOKEN_NULL:
            token_idx = 1
            if token_idx < num_tokens and tokens[token_idx].type != "EOF":
                t = tokens[token_idx]
                raise TrailingDataError(
                    f"Unexpected trailing token {t.value!r} after empty tree closure",
                    line=t.line,
                    column=t.column,
                )
            if META_NODES in metadata and int(metadata[META_NODES]) != 0:
                raise NodeCountMismatchError(
                    f"Declared node count {metadata[META_NODES]} != restored node count 0."
                )
            return BinaryTree(None), metadata

        root_node: Optional[TreeNode] = None
        reconstructed_tokens_for_hash: List[str] = []
        node_count = 0

        # Stack holds: [current_node, branch_to_fill] where branch_to_fill is 'L' or 'R'
        # State:
        # None root initially: awaiting root node
        class Frame:
            def __init__(self, node: TreeNode) -> None:
                self.node = node
                self.filling = "L"  # First fills 'L', then 'R'

        stack: List[Frame] = []

        while token_idx < num_tokens:
            tok = tokens[token_idx]
            if tok.type == "EOF":
                break

            current_tag: Optional[str] = None
            if tok.type == "TAG":
                current_tag = tok.value
                token_idx += 1
                if token_idx >= num_tokens or tokens[token_idx].type == "EOF":
                    raise IncompleteTreeError(
                        f"Dangling branch tag {current_tag} with no following node or null marker",
                        line=tok.line,
                        column=tok.column,
                    )
                tok = tokens[token_idx]

            # At this point, tok is either 'NULL' (#) or 'LABEL'
            if tok.type not in ("NULL", "LABEL"):
                raise FormatSyntaxError(
                    f"Expected node label or null marker '#', found {tok.value!r}",
                    line=tok.line,
                    column=tok.column,
                )

            token_idx += 1

            if root_node is None:
                # Expecting root
                if tok.type == "NULL":
                    root_node = None
                    reconstructed_tokens_for_hash.append(f"{TOKEN_BRANCH_ROOT} {TOKEN_NULL}")
                    break
                else:
                    if strict_branch_tags and current_tag and current_tag != TOKEN_BRANCH_ROOT:
                        raise BranchTagMismatchError(
                            f"Root node must be tagged with [ROOT], found {current_tag}",
                            line=tok.line,
                            column=tok.column,
                        )
                    root_node = TreeNode(tok.value)
                    node_count += 1
                    reconstructed_tokens_for_hash.append(
                        f"{TOKEN_BRANCH_ROOT} {cls._escape_label(tok.value)}"
                    )
                    stack.append(Frame(root_node))
            else:
                if not stack:
                    # Root and all branches were already resolved, but we got another node/token!
                    raise TrailingDataError(
                        f"Extraneous token {tok.value!r} found after entire tree was reconstructed",
                        line=tok.line,
                        column=tok.column,
                    )

                top = stack[-1]
                expected_branch = top.filling
                expected_tag = (
                    TOKEN_BRANCH_LEFT if expected_branch == "L" else TOKEN_BRANCH_RIGHT
                )

                if strict_branch_tags and current_tag and current_tag != expected_tag:
                    raise BranchTagMismatchError(
                        f"Branch tag mismatch for parent '{top.node.label}': expected {expected_tag} for {expected_branch}-child, found {current_tag}",
                        line=tok.line,
                        column=tok.column,
                    )

                tag_for_hash = current_tag or expected_tag

                if tok.type == "NULL":
                    reconstructed_tokens_for_hash.append(f"{tag_for_hash} {TOKEN_NULL}")
                    if expected_branch == "L":
                        top.node.left = None
                        top.filling = "R"
                    else:
                        top.node.right = None
                        stack.pop()
                else:
                    new_node = TreeNode(tok.value)
                    node_count += 1
                    reconstructed_tokens_for_hash.append(
                        f"{tag_for_hash} {cls._escape_label(tok.value)}"
                    )

                    if expected_branch == "L":
                        top.node.left = new_node
                        top.filling = "R"
                    else:
                        top.node.right = new_node
                        stack.pop()

                    # Push new node onto stack to resolve its left and right children
                    stack.append(Frame(new_node))

        # Check if input terminated prematurely
        if stack:
            unresolved = stack[-1]
            branch_desc = "left" if unresolved.filling == "L" else "right"
            raise IncompleteTreeError(
                f"Export data is incomplete: node '{unresolved.node.label}' is missing its {branch_desc} child branch.",
                line=tokens[-1].line,
                column=tokens[-1].column,
            )

        # Check for remaining trailing tokens before EOF
        while token_idx < num_tokens and tokens[token_idx].type != "EOF":
            tok = tokens[token_idx]
            raise TrailingDataError(
                f"Trailing token {tok.value!r} detected after tree was fully restored",
                line=tok.line,
                column=tok.column,
            )

        # 4. Integrity Checks: Node Count & Checksum
        if META_NODES in metadata:
            expected_nodes = int(metadata[META_NODES])
            if node_count != expected_nodes:
                raise NodeCountMismatchError(
                    f"Node count mismatch: header declared {expected_nodes} nodes, but recovered {node_count} nodes."
                )

        if verify_checksum and META_CHECKSUM in metadata:
            expected_cksum = metadata[META_CHECKSUM].lower()
            computed_cksum = cls.compute_checksum(" ".join(reconstructed_tokens_for_hash))
            if expected_cksum != computed_cksum:
                raise ChecksumMismatchError(
                    f"Integrity check failed! Archive checksum mismatch: expected '{expected_cksum}', computed '{computed_cksum}'. The export file has been corrupted or tampered with."
                )

        restored_tree = BinaryTree(root_node)
        return restored_tree, metadata

    @classmethod
    def serialize_preorder_null(cls, tree: BinaryTree) -> str:
        """Serializes tree to standard PREORDER_NULL_MARKER compact token stream.
        Example: 'A B # D # # C # #' for the benchmark tree.
        """
        if tree.is_empty():
            return "#"

        tokens: List[str] = []
        stack: List[Optional[TreeNode]] = [tree.root]
        while stack:
            curr = stack.pop()
            if curr is None:
                tokens.append("#")
            else:
                if " " in curr.label or '"' in curr.label or "#" in curr.label:
                    tokens.append(cls._escape_label(curr.label))
                else:
                    tokens.append(curr.label)
                # Push Right then Left
                stack.append(curr.right)
                stack.append(curr.left)
        return " ".join(tokens)

    @classmethod
    def deserialize_preorder_null(cls, text: str) -> BinaryTree:
        """Restores a BinaryTree from a PREORDER_NULL_MARKER stream.
        Example: 'A B # D # # C # #'
        """
        stripped = text.strip()
        if not stripped:
            raise IncompleteTreeError("Archive payload body is empty: no tree tokens found.")

        lexer = Lexer(stripped)
        tokens = lexer.tokenize()
        if not tokens or tokens[0].type == "EOF":
            raise IncompleteTreeError("Archive payload body is empty: no tree tokens found.")

        if tokens[0].value == "#":
            if len(tokens) > 1 and tokens[1].type != "EOF":
                raise TrailingDataError(
                    f"Trailing token {tokens[1].value!r} after empty tree closure",
                    line=tokens[1].line,
                    column=tokens[1].column,
                )
            return BinaryTree(None)

        class Frame:
            def __init__(self, node: TreeNode) -> None:
                self.node = node
                self.filling = "L"

        root_tok = tokens[0]
        if root_tok.type != "LABEL":
            raise FormatSyntaxError(
                f"Expected root label, found {root_tok.value!r}",
                line=root_tok.line,
                column=root_tok.column,
            )

        root_node = TreeNode(root_tok.value)
        stack: List[Frame] = [Frame(root_node)]
        token_idx = 1
        num_tokens = len(tokens)

        while token_idx < num_tokens and tokens[token_idx].type != "EOF":
            tok = tokens[token_idx]
            token_idx += 1
            if tok.type not in ("NULL", "LABEL"):
                raise FormatSyntaxError(
                    f"Expected node label or null '#', found {tok.value!r}",
                    line=tok.line,
                    column=tok.column,
                )

            if not stack:
                raise TrailingDataError(
                    f"Extraneous token {tok.value!r} found after tree was closed",
                    line=tok.line,
                    column=tok.column,
                )

            top = stack[-1]
            if tok.type == "NULL":
                if top.filling == "L":
                    top.node.left = None
                    top.filling = "R"
                else:
                    top.node.right = None
                    stack.pop()
            else:
                new_node = TreeNode(tok.value)
                if top.filling == "L":
                    top.node.left = new_node
                    top.filling = "R"
                else:
                    top.node.right = new_node
                    stack.pop()
                stack.append(Frame(new_node))

        if stack:
            unres = stack[-1]
            b_desc = "left" if unres.filling == "L" else "right"
            raise IncompleteTreeError(
                f"Export data is incomplete: node '{unres.node.label}' is missing its {b_desc} child branch."
            )

        return BinaryTree(root_node)

