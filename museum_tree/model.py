"""Core data models for the Museum Tree Archiving and Recovery System.

Defines TreeNode and BinaryTree classes with full support for:
- Explicit left and right child position preservation
- Iterative / recursion-safe traversals (preorder, inorder, postorder, level-order)
- Structural and label isomorphism verification
- Tree statistics (node count, height, leaf count)
- Flexible tree construction (tuples, edges, random generator)
"""

from __future__ import annotations
from collections import deque
import random
from typing import Any, Generator, List, Optional, Tuple, Union


class TreeNode:
    """Represents an individual historical node in a binary family tree.

    Attributes:
        label: The string label or name for the historical record.
        left: The left child TreeNode, or None if absent.
        right: The right child TreeNode, or None if absent.
    """

    __slots__ = ("label", "left", "right")

    def __init__(
        self,
        label: str,
        left: Optional[TreeNode] = None,
        right: Optional[TreeNode] = None,
    ) -> None:
        self.label: str = str(label)
        self.left: Optional[TreeNode] = left
        self.right: Optional[TreeNode] = right

    @property
    def is_leaf(self) -> bool:
        """Returns True if the node has neither a left nor a right child."""
        return self.left is None and self.right is None

    @property
    def has_left(self) -> bool:
        """Returns True if the node has a left child."""
        return self.left is not None

    @property
    def has_right(self) -> bool:
        """Returns True if the node has a right child."""
        return self.right is not None

    @property
    def degree(self) -> int:
        """Returns the number of children (0, 1, or 2)."""
        return (1 if self.left is not None else 0) + (1 if self.right is not None else 0)

    def clone(self) -> TreeNode:
        """Creates a deep copy of this subtree."""
        new_left = self.left.clone() if self.left is not None else None
        new_right = self.right.clone() if self.right is not None else None
        return TreeNode(self.label, new_left, new_right)

    def __repr__(self) -> str:
        return f"TreeNode({self.label!r}, left={bool(self.left)}, right={bool(self.right)})"

    def __eq__(self, other: Any) -> bool:
        """Recursively checks structural and label equality."""
        if not isinstance(other, TreeNode):
            return False
        # Use iterative comparison to avoid recursion limit for deep trees
        stack = [(self, other)]
        while stack:
            n1, n2 = stack.pop()
            if n1.label != n2.label:
                return False
            # Check left child presence
            if (n1.left is None) != (n2.left is None):
                return False
            if n1.left is not None and n2.left is not None:
                stack.append((n1.left, n2.left))
            # Check right child presence
            if (n1.right is None) != (n2.right is None):
                return False
            if n1.right is not None and n2.right is not None:
                stack.append((n1.right, n2.right))
        return True


class BinaryTree:
    """Represents a full binary tree of historical relationships.

    Maintains root reference and provides traversal, inspection, and verification utilities.
    """

    def __init__(self, root: Optional[TreeNode] = None) -> None:
        self.root: Optional[TreeNode] = root

    def is_empty(self) -> bool:
        """Returns True if the tree contains no nodes."""
        return self.root is None

    def __len__(self) -> int:
        """Returns total number of nodes in the tree."""
        return self.size()

    def size(self) -> int:
        """Computes the total number of nodes iteratively."""
        if self.root is None:
            return 0
        count = 0
        stack = [self.root]
        while stack:
            node = stack.pop()
            count += 1
            if node.right is not None:
                stack.append(node.right)
            if node.left is not None:
                stack.append(node.left)
        return count

    def height(self) -> int:
        """Computes tree height (0 for empty tree, 1 for root only)."""
        if self.root is None:
            return 0
        # Iterative level-order traversal for height
        queue = deque([self.root])
        depth = 0
        while queue:
            depth += 1
            for _ in range(len(queue)):
                curr = queue.popleft()
                if curr.left is not None:
                    queue.append(curr.left)
                if curr.right is not None:
                    queue.append(curr.right)
        return depth

    def leaf_count(self) -> int:
        """Returns the number of leaf nodes in the tree."""
        if self.root is None:
            return 0
        leaves = 0
        stack = [self.root]
        while stack:
            node = stack.pop()
            if node.is_leaf:
                leaves += 1
            else:
                if node.right is not None:
                    stack.append(node.right)
                if node.left is not None:
                    stack.append(node.left)
        return leaves

    def preorder(self) -> List[str]:
        """Iterative Preorder traversal (Root -> Left -> Right)."""
        if self.root is None:
            return []
        result: List[str] = []
        stack = [self.root]
        while stack:
            node = stack.pop()
            result.append(node.label)
            if node.right is not None:
                stack.append(node.right)
            if node.left is not None:
                stack.append(node.left)
        return result

    def inorder(self) -> List[str]:
        """Iterative Inorder traversal (Left -> Root -> Right)."""
        if self.root is None:
            return []
        result: List[str] = []
        stack: List[TreeNode] = []
        curr: Optional[TreeNode] = self.root
        while curr is not None or stack:
            while curr is not None:
                stack.append(curr)
                curr = curr.left
            curr = stack.pop()
            result.append(curr.label)
            curr = curr.right
        return result

    def postorder(self) -> List[str]:
        """Iterative Postorder traversal (Left -> Right -> Root)."""
        if self.root is None:
            return []
        result: List[str] = []
        stack1 = [self.root]
        stack2: List[TreeNode] = []
        while stack1:
            node = stack1.pop()
            stack2.append(node)
            if node.left is not None:
                stack1.append(node.left)
            if node.right is not None:
                stack1.append(node.right)
        while stack2:
            result.append(stack2.pop().label)
        return result

    def level_order(self) -> List[List[str]]:
        """Level-by-level traversal as lists of labels."""
        if self.root is None:
            return []
        levels: List[List[str]] = []
        queue = deque([self.root])
        while queue:
            level: List[str] = []
            for _ in range(len(queue)):
                node = queue.popleft()
                level.append(node.label)
                if node.left is not None:
                    queue.append(node.left)
                if node.right is not None:
                    queue.append(node.right)
            levels.append(level)
        return levels

    def compare_structure(self, other: BinaryTree) -> Tuple[bool, str]:
        """Performs a comprehensive structural and link comparison with another tree.

        Returns:
            (True, "Trees are structurally and content-wise identical") if identical,
            or (False, <detailed failure reason>) highlighting the exact mismatch.
        """
        if self.root is None and other.root is None:
            return True, "Both trees are empty."
        if (self.root is None) != (other.root is None):
            return False, f"Root mismatch: one tree is empty ({self.root}), other is not ({other.root})."

        # Compare node by node along with their paths from root
        stack = [(self.root, other.root, "ROOT")]
        while stack:
            n1, n2, path = stack.pop()
            assert n1 is not None and n2 is not None

            if n1.label != n2.label:
                return False, f"Label mismatch at {path}: original '{n1.label}' != restored '{n2.label}'."

            # Left child check
            if n1.left is not None and n2.left is None:
                return False, f"Branch asymmetry at {path}: original has left child '{n1.left.label}' but restored has None."
            if n1.left is None and n2.left is not None:
                return False, f"Branch asymmetry at {path}: original has no left child (None) but restored has left child '{n2.left.label}'."

            # Right child check
            if n1.right is not None and n2.right is None:
                return False, f"Branch asymmetry at {path}: original has right child '{n1.right.label}' but restored has None."
            if n1.right is None and n2.right is not None:
                return False, f"Branch asymmetry at {path}: original has no right child (None) but restored has right child '{n2.right.label}'."

            if n1.right is not None and n2.right is not None:
                stack.append((n1.right, n2.right, f"{path} -> Right({n1.right.label})"))
            if n1.left is not None and n2.left is not None:
                stack.append((n1.left, n2.left, f"{path} -> Left({n1.left.label})"))

        return True, "Trees are structurally and content-wise identical."

    def __eq__(self, other: Any) -> bool:
        if not isinstance(other, BinaryTree):
            return False
        if self.root is None:
            return other.root is None
        if other.root is None:
            return False
        return self.root == other.root

    def clone(self) -> BinaryTree:
        """Returns a deep copy of the tree."""
        return BinaryTree(self.root.clone() if self.root else None)

    # -------------------------------------------------------------------------
    # Factory & Construction Helpers
    # -------------------------------------------------------------------------

    @classmethod
    def from_tuple(cls, spec: Optional[Union[str, Tuple]]) -> BinaryTree:
        """Constructs a tree from nested tuples: (label, left_spec, right_spec).

        Examples:
            BinaryTree.from_tuple("A")
            BinaryTree.from_tuple(("A", ("B", None, "D"), "C"))
        """
        def _parse(s: Any) -> Optional[TreeNode]:
            if s is None:
                return None
            if isinstance(s, (str, int)):
                return TreeNode(str(s))
            if isinstance(s, tuple):
                if len(s) == 1:
                    return TreeNode(str(s[0]))
                if len(s) == 2:
                    return TreeNode(str(s[0]), _parse(s[1]), None)
                if len(s) == 3:
                    return TreeNode(str(s[0]), _parse(s[1]), _parse(s[2]))
                raise ValueError(f"Invalid tuple spec length {len(s)}: {s}")
            raise TypeError(f"Unsupported spec type: {type(s)}")

        return cls(_parse(spec))

    @classmethod
    def from_edges(
        cls,
        root_label: str,
        edges: List[Tuple[str, str, str]],
    ) -> BinaryTree:
        """Constructs a tree from a list of directed branch edges.

        Args:
            root_label: The label of the root node.
            edges: List of tuples (parent_label, branch_type, child_label)
                   where branch_type is 'L' or 'R' (case-insensitive).

        Raises:
            ValueError: If a parent node does not exist or branch is already occupied.
        """
        nodes: dict[str, TreeNode] = {root_label: TreeNode(root_label)}
        for parent_lbl, branch, child_lbl in edges:
            if parent_lbl not in nodes:
                raise ValueError(f"Parent '{parent_lbl}' not yet defined in edge list.")
            branch_clean = branch.strip().upper()
            if branch_clean not in ("L", "R", "LEFT", "RIGHT"):
                raise ValueError(f"Invalid branch specifier '{branch}': must be 'L' or 'R'.")

            child_node = TreeNode(child_lbl)
            nodes[child_lbl] = child_node
            parent_node = nodes[parent_lbl]

            if branch_clean in ("L", "LEFT"):
                if parent_node.left is not None:
                    raise ValueError(f"Parent '{parent_lbl}' already has left child '{parent_node.left.label}'.")
                parent_node.left = child_node
            else:
                if parent_node.right is not None:
                    raise ValueError(f"Parent '{parent_lbl}' already has right child '{parent_node.right.label}'.")
                parent_node.right = child_node

        return cls(nodes[root_label])

    @classmethod
    def generate_random(
        cls,
        num_nodes: int,
        seed: Optional[int] = None,
        prefix: str = "N",
    ) -> BinaryTree:
        """Generates a random binary tree with exactly `num_nodes` nodes.

        Useful for stress tests, benchmarking, and round-trip verification up to 2,000 nodes.
        Preserves varying topologies (balanced, skewed, left-only, right-only branches).
        """
        if num_nodes <= 0:
            return cls(None)

        rng = random.Random(seed)
        root = TreeNode(f"{prefix}1")
        # List of available open branch slots: (parent_node, 'L' or 'R')
        available_slots: List[Tuple[TreeNode, str]] = [(root, "L"), (root, "R")]

        for i in range(2, num_nodes + 1):
            slot_idx = rng.randrange(len(available_slots))
            parent_node, branch = available_slots.pop(slot_idx)
            new_node = TreeNode(f"{prefix}{i}")
            if branch == "L":
                parent_node.left = new_node
            else:
                parent_node.right = new_node

            available_slots.append((new_node, "L"))
            available_slots.append((new_node, "R"))

        return cls(root)

    def validate(self) -> Tuple[bool, str]:
        """Validates all strict binary tree invariants.

        Verifies:
        1. Tree is empty or has a single root.
        2. No cyclic references (directed or undirected graph loops).
        3. Every node has at most one incoming parent pointer.
        4. Every node has at most one left child and at most one right child.

        Returns:
            (True, "Tree is a valid binary tree.") if valid,
            or (False, <diagnostic message>) explaining the specific violation.
        """
        if self.root is None:
            return True, "Tree is a valid binary tree (empty tree)."

        visited_nodes: set[int] = set()
        stack: List[TreeNode] = [self.root]

        while stack:
            curr = stack.pop()
            node_id = id(curr)

            if node_id in visited_nodes:
                return (
                    False,
                    f"Cyclic reference or multi-parent detected at node '{curr.label}' (id={node_id}). "
                    "A valid binary tree cannot contain cycles or multiple incoming parent edges.",
                )

            visited_nodes.add(node_id)

            if curr.right is not None:
                stack.append(curr.right)
            if curr.left is not None:
                stack.append(curr.left)

        return True, "Tree is a valid binary tree."

    def assert_valid(self) -> None:
        """Raises ValueError if the tree violates any binary tree invariant."""
        is_valid, msg = self.validate()
        if not is_valid:
            raise ValueError(msg)

