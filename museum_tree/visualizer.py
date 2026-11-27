"""Visualization and comparison utilities for historical binary trees.

Provides:
- Unicode / ASCII box branch diagrams with explicit [L] and [R] designations
- Explicit visual marking for absent branches (e.g. left-only or right-only children)
- Side-by-side structural comparison views
- Comprehensive traversal and integrity verification reports
"""

from __future__ import annotations
import sys
from typing import List, Optional, Tuple
from museum_tree.model import BinaryTree, TreeNode


class TreeVisualizer:
    """Renders binary trees into human-readable views and generates comparison reports."""

    @staticmethod
    def _can_encode_unicode() -> bool:
        """Checks if sys.stdout can safely encode Unicode box characters."""
        try:
            encoding = getattr(sys.stdout, "encoding", None) or "ascii"
            "├── └── ∅".encode(encoding)
            return True
        except Exception:
            return False

    @classmethod
    def render_tree(
        cls,
        tree: BinaryTree,
        show_empty_slots: bool = True,
        use_ascii: Optional[bool] = None,
    ) -> str:
        r"""Renders tree structure with explicit branch connectors and direction indicators.

        Args:
            tree: The BinaryTree to render.
            show_empty_slots: If True, explicitly marks absent child when sibling exists.
            use_ascii: If True, uses standard 7-bit ASCII (+, |, \) instead of Unicode (├──, └──).
                       If None, automatically detects console capability.

        Returns:
            Formatted multiline string showing the tree structure.
        """
        if tree.is_empty():
            return "<Empty Tree (No Nodes)>"

        if use_ascii is None:
            use_ascii = not cls._can_encode_unicode()

        c_branch = "|-- " if use_ascii else "├── "
        c_last = "\\-- " if use_ascii else "└── "
        c_vert = "|   " if use_ascii else "│   "
        c_empty = "    "
        c_null = "(empty)" if use_ascii else "∅ (empty)"

        lines: List[str] = []
        assert tree.root is not None
        lines.append(f"{tree.root.label} [ROOT]")

        def _build_lines(
            node: TreeNode,
            prefix: str = "",
        ) -> None:
            # We want to display left child then right child
            # If both are None, node is a leaf, nothing to recurse
            if node.is_leaf:
                return

            has_l = node.left is not None
            has_r = node.right is not None

            # Case 1: Both children exist
            if has_l and has_r:
                # Left child
                lines.append(f"{prefix}{c_branch}[L] {node.left.label}")  # type: ignore[union-attr]
                _build_lines(node.left, prefix + c_vert)  # type: ignore[arg-type]
                # Right child
                lines.append(f"{prefix}{c_last}[R] {node.right.label}")  # type: ignore[union-attr]
                _build_lines(node.right, prefix + c_empty)  # type: ignore[arg-type]

            # Case 2: Only Left child exists (Right child is absent!)
            elif has_l and not has_r:
                lines.append(f"{prefix}{c_branch if show_empty_slots else c_last}[L] {node.left.label}")  # type: ignore[union-attr]
                _build_lines(node.left, prefix + (c_vert if show_empty_slots else c_empty))  # type: ignore[arg-type]
                if show_empty_slots:
                    lines.append(f"{prefix}{c_last}[R] {c_null}")

            # Case 3: Only Right child exists (Left child is absent!)
            elif not has_l and has_r:
                if show_empty_slots:
                    lines.append(f"{prefix}{c_branch}[L] {c_null}")
                lines.append(f"{prefix}{c_last}[R] {node.right.label}")  # type: ignore[union-attr]
                _build_lines(node.right, prefix + c_empty)  # type: ignore[arg-type]

        _build_lines(tree.root)
        return "\n".join(lines)

    @classmethod
    def render_indented(cls, tree: BinaryTree) -> str:
        """Renders tree as an indented list format."""
        if tree.is_empty():
            return "<Empty Tree>"

        lines: List[str] = []

        def _traverse(node: Optional[TreeNode], depth: int, branch: str) -> None:
            indent = "  " * depth
            if node is None:
                null_rep = "∅ (empty)" if cls._can_encode_unicode() else "(empty)"
                lines.append(f"{indent}[{branch}] {null_rep}")
                return
            lines.append(f"{indent}[{branch}] {node.label}")
            if not node.is_leaf:
                _traverse(node.left, depth + 1, "L")
                _traverse(node.right, depth + 1, "R")

        assert tree.root is not None
        lines.append(f"[ROOT] {tree.root.label}")
        if not tree.root.is_leaf:
            _traverse(tree.root.left, 1, "L")
            _traverse(tree.root.right, 1, "R")

        return "\n".join(lines)

    @classmethod
    def render_side_by_side(
        cls,
        tree_a: BinaryTree,
        tree_b: BinaryTree,
        label_a: str = "ORIGINAL TREE",
        label_b: str = "RESTORED TREE",
        col_width: int = 40,
    ) -> str:
        """Renders two trees side-by-side in columns for visual diffing."""
        view_a = cls.render_tree(tree_a).splitlines()
        view_b = cls.render_tree(tree_b).splitlines()

        max_lines = max(len(view_a), len(view_b))
        header_a = f"== {label_a} ==".ljust(col_width)
        header_b = f"== {label_b} =="
        sep_a = ("-" * len(label_a) + "----").ljust(col_width)
        sep_b = "-" * len(label_b) + "----"

        out: List[str] = [
            f"{header_a} | {header_b}",
            f"{sep_a} | {sep_b}",
        ]

        for i in range(max_lines):
            line_a = view_a[i] if i < len(view_a) else ""
            line_b = view_b[i] if i < len(view_b) else ""
            out.append(f"{line_a.ljust(col_width)} | {line_b}")

        return "\n".join(out)

    @classmethod
    def comparison_report(
        cls,
        original: BinaryTree,
        restored: BinaryTree,
        title: str = "HISTORICAL TREE RECOVERY VERIFICATION",
    ) -> str:
        """Generates a complete comparison report checking traversals and links."""
        orig_pre = original.preorder()
        rest_pre = restored.preorder()
        pre_match = (orig_pre == rest_pre)

        orig_in = original.inorder()
        rest_in = restored.inorder()
        in_match = (orig_in == rest_in)

        orig_post = original.postorder()
        rest_post = restored.postorder()
        post_match = (orig_post == rest_post)

        struct_match, struct_reason = original.compare_structure(restored)

        # Level orders formatted compactly
        orig_levels = " / ".join(",".join(lvl) for lvl in original.level_order())
        rest_levels = " / ".join(",".join(lvl) for lvl in restored.level_order())
        level_match = (orig_levels == rest_levels)

        overall_success = pre_match and in_match and post_match and struct_match

        banner_width = 76
        border = "=" * banner_width
        divider = "-" * banner_width

        def fmt_row(metric: str, orig_val: str, rest_val: str, status: bool) -> str:
            st = "[PASS] MATCH" if status else "[FAIL] MISMATCH"
            return f"  {metric:<20} | {orig_val:<22} | {rest_val:<22} | {st}"

        lines = [
            border,
            f"  {title}".center(banner_width),
            border,
            f"  {'Metric / Traversal':<20} | {'Original Record':<22} | {'Restored Record':<22} | Status",
            divider,
            fmt_row("Node Count", str(original.size()), str(restored.size()), original.size() == restored.size()),
            fmt_row("Tree Height", str(original.height()), str(restored.height()), original.height() == restored.height()),
            fmt_row("Leaf Count", str(original.leaf_count()), str(restored.leaf_count()), original.leaf_count() == restored.leaf_count()),
            divider,
            fmt_row("Preorder Traversal", str(orig_pre), str(rest_pre), pre_match),
            fmt_row("Inorder Traversal", str(orig_in), str(rest_in), in_match),
            fmt_row("Postorder Traversal", str(orig_post), str(rest_post), post_match),
            fmt_row("Level-by-Level", orig_levels, rest_levels, level_match),
            divider,
            f"  Structural Isomorphism Check:",
            f"    Result : {'PASS (Identical links & absent branch preservation)' if struct_match else 'FAIL'}",
            f"    Details: {struct_reason}",
            border,
            f"  OVERALL AUDIT VERDICT: {'PASSED - 100% LOSSLESS RECOVERY' if overall_success else 'FAILED - DATA CORRUPTED'}",
            border,
        ]

        return "\n".join(lines)
