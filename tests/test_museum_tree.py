"""Comprehensive tests for the Museum Tree Archiving and Recovery System.

Validates:
- Exact functional requirements & illustrative example
- Lossless preservation of absent branches (left-only and right-only)
- Round-trip integrity across multiple topologies
- Duplicate labels and special character handling
- Scalability to 2,000 nodes without recursion limits
- Detection and explanation of damaged, truncated, or malformed inputs
"""

import pytest

from museum_tree.model import BinaryTree, TreeNode
from museum_tree.serializer import (
    BranchTagMismatchError,
    ChecksumMismatchError,
    FormatSyntaxError,
    HeaderError,
    IncompleteTreeError,
    NodeCountMismatchError,
    TrailingDataError,
    TreeArchivalError,
    TreeSerializer,
)
from museum_tree.visualizer import TreeVisualizer


# -----------------------------------------------------------------------------
# 1. Illustrative Example & Core Traversals
# -----------------------------------------------------------------------------

def test_illustrative_example_exact_match():
    """Validates the exact example from the problem description:

    Original tree: A with left child B and right child C; B has right child D.
    Expected after restore:
      preorder: [A, B, D, C]
      inorder:  [B, D, A, C]
      and identical links including missing branches (B.left is None, B.right is D).
    """
    # 1. Construct original tree
    root = TreeNode(
        "A",
        left=TreeNode("B", left=None, right=TreeNode("D")),
        right=TreeNode("C"),
    )
    original_tree = BinaryTree(root)

    # Verify original traversals
    assert original_tree.preorder() == ["A", "B", "D", "C"]
    assert original_tree.inorder() == ["B", "D", "A", "C"]
    assert original_tree.postorder() == ["D", "B", "C", "A"]

    # 2. Export to text
    saved_text = TreeSerializer.serialize(original_tree, style="indented")

    # 3. Clear in-memory reference
    del original_tree
    original_tree = None

    # 4. Restore from saved text alone
    restored_tree, metadata = TreeSerializer.deserialize(saved_text)

    # 5. Verify restored traversals
    assert restored_tree.preorder() == ["A", "B", "D", "C"]
    assert restored_tree.inorder() == ["B", "D", "A", "C"]
    assert restored_tree.postorder() == ["D", "B", "C", "A"]

    # 6. Verify identical links including absent branches
    r_root = restored_tree.root
    assert r_root is not None
    assert r_root.label == "A"

    assert r_root.left is not None
    assert r_root.left.label == "B"
    assert r_root.left.left is None  # Left branch of B MUST be absent!
    assert r_root.left.right is not None
    assert r_root.left.right.label == "D"
    assert r_root.left.right.left is None
    assert r_root.left.right.right is None

    assert r_root.right is not None
    assert r_root.right.label == "C"
    assert r_root.right.left is None
    assert r_root.right.right is None


# -----------------------------------------------------------------------------
# 2. Topology Round-Trip Tests
# -----------------------------------------------------------------------------

def test_empty_tree_roundtrip():
    """Validates empty tree archiving and recovery."""
    empty_tree = BinaryTree(None)
    text = TreeSerializer.serialize(empty_tree)
    restored, meta = TreeSerializer.deserialize(text)
    assert restored.is_empty()
    assert restored.size() == 0
    assert meta.get("NODES") == "0"


def test_single_node_roundtrip():
    """Validates single-node tree archiving and recovery."""
    tree = BinaryTree(TreeNode("SolitaryRecord"))
    text = TreeSerializer.serialize(tree)
    restored, _ = TreeSerializer.deserialize(text)
    assert restored.size() == 1
    assert restored.root.label == "SolitaryRecord"
    assert restored.root.left is None
    assert restored.root.right is None


def test_left_skewed_chain():
    """Validates deep left-skewed tree (every right child is absent)."""
    curr = TreeNode("N5")
    for i in range(4, 0, -1):
        curr = TreeNode(f"N{i}", left=curr, right=None)
    tree = BinaryTree(curr)

    assert tree.size() == 5
    text = TreeSerializer.serialize(tree)
    restored, _ = TreeSerializer.deserialize(text)

    is_identical, reason = tree.compare_structure(restored)
    assert is_identical, reason

    # Explicitly check that every right branch is None
    node = restored.root
    for i in range(1, 5):
        assert node.label == f"N{i}"
        assert node.right is None
        assert node.left is not None
        node = node.left
    assert node.label == "N5"
    assert node.left is None and node.right is None


def test_right_skewed_chain():
    """Validates deep right-skewed tree (every left child is absent)."""
    curr = TreeNode("R5")
    for i in range(4, 0, -1):
        curr = TreeNode(f"R{i}", left=None, right=curr)
    tree = BinaryTree(curr)

    assert tree.size() == 5
    text = TreeSerializer.serialize(tree)
    restored, _ = TreeSerializer.deserialize(text)

    is_identical, reason = tree.compare_structure(restored)
    assert is_identical, reason

    node = restored.root
    for i in range(1, 5):
        assert node.label == f"R{i}"
        assert node.left is None
        assert node.right is not None
        node = node.right
    assert node.label == "R5"
    assert node.left is None and node.right is None


def test_zigzag_tree():
    """Validates zig-zag alternating branches (L -> R -> L -> R)."""
    # Root -> L(1) -> R(2) -> L(3) -> R(4)
    n4 = TreeNode("4")
    n3 = TreeNode("3", left=None, right=n4)
    n2 = TreeNode("2", left=n3, right=None)
    n1 = TreeNode("1", left=None, right=n2)
    root = TreeNode("0", left=n1, right=None)
    tree = BinaryTree(root)

    text = TreeSerializer.serialize(tree)
    restored, _ = TreeSerializer.deserialize(text)

    is_identical, reason = tree.compare_structure(restored)
    assert is_identical, reason


# -----------------------------------------------------------------------------
# 3. Edge Cases: Duplicate Labels & Special Characters
# -----------------------------------------------------------------------------

def test_duplicate_labels_handled_losslessly():
    """Preorder + Inorder alone fails on duplicate labels.

    MTAF uses explicit topology tokens and null markers, so duplicate labels
    are preserved with 100% fidelity.
    """
    root = TreeNode(
        "George",
        left=TreeNode("George", left=TreeNode("George"), right=None),
        right=TreeNode("George", left=None, right=TreeNode("George")),
    )
    tree = BinaryTree(root)
    assert tree.size() == 5
    assert tree.preorder() == ["George", "George", "George", "George", "George"]
    assert tree.inorder() == ["George", "George", "George", "George", "George"]

    text = TreeSerializer.serialize(tree)
    restored, _ = TreeSerializer.deserialize(text)

    is_identical, reason = tree.compare_structure(restored)
    assert is_identical, reason
    assert restored.root.left.right is None
    assert restored.root.right.left is None


def test_special_characters_and_escaping():
    """Tests labels with spaces, quotes, newlines, commas, and unicode."""
    labels = [
        'King "The Great" Charles',
        "Queen Mary, Regent of Scotland",
        "Record #4092-B",
        "Line 1\nLine 2\tTabbed",
        "René d'Anjou & São Pedro",
    ]
    tree = BinaryTree.from_tuple(
        (
            labels[0],
            (labels[1], labels[2], None),
            (labels[3], None, labels[4]),
        )
    )

    text = TreeSerializer.serialize(tree, style="indented")
    restored, _ = TreeSerializer.deserialize(text)

    is_identical, reason = tree.compare_structure(restored)
    assert is_identical, reason
    assert restored.root.label == labels[0]
    assert restored.root.left.label == labels[1]
    assert restored.root.left.left.label == labels[2]
    assert restored.root.right.label == labels[3]
    assert restored.root.right.right.label == labels[4]


# -----------------------------------------------------------------------------
# 4. Formats: Indented vs Compact Token Stream
# -----------------------------------------------------------------------------

def test_compact_and_indented_equivalence():
    """Checks that both indented and compact styles serialize and restore identically."""
    tree = BinaryTree.from_tuple(("Root", ("L1", "L2", "L3"), ("R1", None, "R3")))

    indented_text = TreeSerializer.serialize(tree, style="indented")
    compact_text = TreeSerializer.serialize(tree, style="compact")

    t_indented, _ = TreeSerializer.deserialize(indented_text)
    t_compact, _ = TreeSerializer.deserialize(compact_text)

    assert tree == t_indented
    assert tree == t_compact


# -----------------------------------------------------------------------------
# 5. Scale / Stress Test: 2,000 Nodes
# -----------------------------------------------------------------------------

def test_scale_2000_nodes():
    """Validates the problem scope limit of 2,000 nodes without stack overflow."""
    tree = BinaryTree.generate_random(num_nodes=2000, seed=777, prefix="HistoricalNode_")
    assert tree.size() == 2000

    text = TreeSerializer.serialize(tree, style="compact")
    restored, meta = TreeSerializer.deserialize(text, verify_checksum=True)

    assert restored.size() == 2000
    assert meta.get("NODES") == "2000"
    is_identical, reason = tree.compare_structure(restored)
    assert is_identical, reason


# -----------------------------------------------------------------------------
# 6. Damaged / Malformed Input Detection
# -----------------------------------------------------------------------------

def test_damaged_missing_header():
    """Archive missing magic header is rejected."""
    bad_data = """# NODES: 2
[ROOT] "A"
  [L] "B"
"""
    with pytest.raises(HeaderError) as exc:
        TreeSerializer.deserialize(bad_data)
    assert "Missing or invalid archive magic header" in str(exc.value)


def test_damaged_tampered_checksum():
    """Corrupted data payload failing checksum is rejected."""
    tree = BinaryTree.from_tuple(("Alpha", "Beta", "Gamma"))
    valid_text = TreeSerializer.serialize(tree)

    # Tamper with one label in payload
    tampered_text = valid_text.replace('"Beta"', '"CorruptedBeta"')

    with pytest.raises(ChecksumMismatchError) as exc:
        TreeSerializer.deserialize(tampered_text, verify_checksum=True)
    assert "checksum mismatch" in str(exc.value).lower()


def test_damaged_incomplete_tree_truncated():
    """Truncated archive cut off prematurely is rejected with line/col diagnostics."""
    truncated = """# MUSEUM-TREE-ARCHIVE-V1
# NODES: 3
[ROOT] "A"
  [L] "B"
    [L] #
"""
    with pytest.raises(IncompleteTreeError) as exc:
        TreeSerializer.deserialize(truncated)
    assert "incomplete" in str(exc.value).lower()
    assert "missing" in str(exc.value).lower()


def test_damaged_trailing_data():
    """Archive containing extra data after tree root closure is rejected."""
    trailing = """# MUSEUM-TREE-ARCHIVE-V1
[ROOT] "A"
  [L] #
  [R] #
[ROOT] "PhantomNode"
  [L] #
  [R] #
"""
    with pytest.raises(TrailingDataError) as exc:
        TreeSerializer.deserialize(trailing)
    assert "PhantomNode" in str(exc.value) or "trailing" in str(exc.value).lower()


def test_damaged_node_count_mismatch():
    """Header declaring wrong node count is rejected."""
    mismatched = """# MUSEUM-TREE-ARCHIVE-V1
# NODES: 99
[ROOT] "A"
  [L] #
  [R] #
"""
    with pytest.raises(NodeCountMismatchError) as exc:
        TreeSerializer.deserialize(mismatched)
    assert "declared 99 nodes, but recovered 1" in str(exc.value)


def test_damaged_branch_tag_mismatch():
    """Mismatched branch tag is rejected."""
    bad_tag = """# MUSEUM-TREE-ARCHIVE-V1
[ROOT] "A"
  [R] "IllegalFirstChild"
    [L] #
    [R] #
"""
    with pytest.raises(BranchTagMismatchError) as exc:
        TreeSerializer.deserialize(bad_tag, strict_branch_tags=True)
    assert "expected [L] for L-child, found [R]" in str(exc.value)


def test_damaged_unterminated_string():
    """Unclosed quotes are rejected with syntax error."""
    bad_syntax = """# MUSEUM-TREE-ARCHIVE-V1
[ROOT] "Unclosed label string
  [L] #
  [R] #
"""
    with pytest.raises(FormatSyntaxError) as exc:
        TreeSerializer.deserialize(bad_syntax)
    assert "unterminated" in str(exc.value).lower()


# -----------------------------------------------------------------------------
# 7. Visualizer & Reports
# -----------------------------------------------------------------------------

def test_visualizer_report_and_views():
    """Validates visualizer generation."""
    tree = BinaryTree.from_tuple(("A", ("B", None, "D"), "C"))
    rendered = TreeVisualizer.render_tree(tree, show_empty_slots=True, use_ascii=True)
    assert "A [ROOT]" in rendered
    assert "[L] B" in rendered
    assert "[L] (empty)" in rendered
    assert "[R] D" in rendered
    assert "[R] C" in rendered

    indented = TreeVisualizer.render_indented(tree)
    assert "[ROOT] A" in indented

    side_by_side = TreeVisualizer.render_side_by_side(tree, tree)
    assert "ORIGINAL TREE" in side_by_side
    assert "RESTORED TREE" in side_by_side

    report = TreeVisualizer.comparison_report(tree, tree)
    assert "100% LOSSLESS RECOVERY" in report
    assert "Preorder Traversal" in report
    assert "Inorder Traversal" in report


# -----------------------------------------------------------------------------
# 8. Complete 21-Item Section 16 Checklist Verification Tests
# -----------------------------------------------------------------------------

def test_complete_binary_tree_roundtrip():
    """Item 3: Validates a complete balanced binary tree (e.g. 7 nodes)."""
    #        1
    #      /   \
    #     2     3
    #    / \   / \
    #   4   5 6   7
    tree = BinaryTree.from_tuple(("1", ("2", "4", "5"), ("3", "6", "7")))
    assert tree.size() == 7
    assert tree.height() == 3
    assert tree.leaf_count() == 4

    text = TreeSerializer.serialize(tree)
    restored, _ = TreeSerializer.deserialize(text)
    is_identical, reason = tree.compare_structure(restored)
    assert is_identical, reason
    assert tree.preorder() == restored.preorder()
    assert tree.inorder() == restored.inorder()
    assert tree.postorder() == restored.postorder()


def test_deep_unbalanced_tree():
    """Item 6: Deep unbalanced tree with branches alternating at irregular depths."""
    # N1 -> L: N2 -> R: N3 -> R: N4 -> L: N5
    n5 = TreeNode("N5")
    n4 = TreeNode("N4", left=n5, right=None)
    n3 = TreeNode("N3", left=None, right=n4)
    n2 = TreeNode("N2", left=None, right=n3)
    root = TreeNode("N1", left=n2, right=None)
    tree = BinaryTree(root)

    text = TreeSerializer.serialize(tree)
    restored, _ = TreeSerializer.deserialize(text)
    is_identical, reason = tree.compare_structure(restored)
    assert is_identical, reason


def test_multiple_absent_branches():
    """Item 7: Tree with multiple sparse absent branches across multiple generations."""
    tree = BinaryTree.from_tuple(
        (
            "DynastyRoot",
            ("BranchL", None, ("DeepL_R", "Leaf1", None)),
            ("BranchR", ("DeepR_L", None, "Leaf2"), None),
        )
    )
    text = TreeSerializer.serialize(tree)
    restored, _ = TreeSerializer.deserialize(text)
    is_identical, reason = tree.compare_structure(restored)
    assert is_identical, reason


def test_preorder_null_marker_compact_format():
    """Items 9, 10, 11: Validates standard PREORDER_NULL_MARKER compact format:
    e.g. 'A B # D # # C # #' for the benchmark tree.
    """
    root = TreeNode("A", left=TreeNode("B", left=None, right=TreeNode("D")), right=TreeNode("C"))
    orig_tree = BinaryTree(root)

    # Serialize to compact preorder null stream
    compact_str = TreeSerializer.serialize_preorder_null(orig_tree)
    assert compact_str == "A B # D # # C # #"

    # Deserialize directly from compact preorder null stream
    restored = TreeSerializer.deserialize_preorder_null(compact_str)
    assert restored.preorder() == ["A", "B", "D", "C"]
    assert restored.inorder() == ["B", "D", "A", "C"]
    assert restored.postorder() == ["D", "B", "C", "A"]

    is_identical, reason = orig_tree.compare_structure(restored)
    assert is_identical, reason


def test_fundamental_archival_restoration_cycle():
    """Fundamental Test:
    Original Tree -> Serialize -> Delete Original -> Deserialize -> Verify
    Verifies full structural representation as well as traversals.
    """
    orig = BinaryTree.from_tuple(("King", ("PrinceA", None, "DukeC"), ("PrincessB", "BaronD", None)))
    pre_expected = orig.preorder()
    in_expected = orig.inorder()
    post_expected = orig.postorder()
    serialized = TreeSerializer.serialize(orig)

    # Delete original object completely
    del orig
    orig = None

    # Restore from serialized string alone
    recovered, meta = TreeSerializer.deserialize(serialized)
    assert recovered.preorder() == pre_expected
    assert recovered.inorder() == in_expected
    assert recovered.postorder() == post_expected
    assert recovered.root.label == "King"
    assert recovered.root.left.left is None
    assert recovered.root.left.right.label == "DukeC"
    assert recovered.root.right.left.label == "BaronD"
    assert recovered.root.right.right is None


def test_damaged_invalid_token():
    """Item 15: Invalid token / character in tree stream."""
    bad_data = """# MUSEUM-TREE-ARCHIVE-V1
[ROOT] "A"
  [L] $INVALID$
"""
    with pytest.raises(FormatSyntaxError) as exc:
        TreeSerializer.deserialize(bad_data)
    assert "unexpected character" in str(exc.value).lower() or "$" in str(exc.value)


def test_damaged_missing_token():
    """Item 16: Missing null marker or child token causes incomplete stream rejection."""
    bad_data = """# MUSEUM-TREE-ARCHIVE-V1
[ROOT] "A"
  [L] "B"
    [L] #
"""
    with pytest.raises(IncompleteTreeError):
        TreeSerializer.deserialize(bad_data)


def test_cyclic_tree_rejection():
    """Item 20: Validates that tree with a cycle is detected and rejected."""
    node_a = TreeNode("A")
    node_b = TreeNode("B")
    node_c = TreeNode("C")
    node_a.left = node_b
    node_b.left = node_c
    node_c.right = node_a  # Cycle back to root A!

    cyclic_tree = BinaryTree(node_a)
    is_valid, reason = cyclic_tree.validate()
    assert not is_valid
    assert "Cyclic reference" in reason

    with pytest.raises(ValueError) as exc:
        cyclic_tree.assert_valid()
    assert "Cyclic reference" in str(exc.value)


def test_invalid_parent_relationships():
    """Item 21: Validates that multiple parents pointing to the same child is rejected."""
    child_shared = TreeNode("SharedChild")
    parent_l = TreeNode("ParentL", left=child_shared, right=None)
    parent_r = TreeNode("ParentR", left=child_shared, right=None)
    root = TreeNode("Root", left=parent_l, right=parent_r)

    multi_parent_tree = BinaryTree(root)
    is_valid, reason = multi_parent_tree.validate()
    assert not is_valid
    assert "multi-parent detected" in reason

    with pytest.raises(ValueError) as exc:
        multi_parent_tree.assert_valid()
    assert "multi-parent" in str(exc.value)

