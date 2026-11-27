"""Museum Tree Archiving and Recovery System - Demonstration Script

Demonstrates the core requirements:
1. Export an unseen binary tree of historical relationships with absent positions.
2. Clear the in-memory tree object completely.
3. Restore the identical tree from the saved text alone.
4. Verify its shape, reporting before/after structure and traversals (preorder & inorder).
5. Demonstrate rejection of damaged exports with precise diagnostic explanations.
"""

from __future__ import annotations
import sys

from museum_tree.model import BinaryTree, TreeNode
from museum_tree.serializer import (
    TreeArchivalError,
    TreeSerializer,
)
from museum_tree.visualizer import TreeVisualizer


def configure_terminal_encoding() -> None:
    """Configures stdout encoding for Windows console environments."""
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass


def main() -> None:
    configure_terminal_encoding()

    divider = "=" * 78
    section_div = "-" * 78

    print(divider)
    print("  THE MUSEUM'S VANISHING FAMILY TREES: RECOVERY SYSTEM DEMO".center(78))
    print(divider)

    # -------------------------------------------------------------------------
    # PART 1: The Problem Context & The Illustrative Example
    # -------------------------------------------------------------------------
    print("\n[PART 1: THE ILLUSTRATIVE BENCHMARK TREE]")
    print("Historical Problem Scenario:")
    print("  A museum maintains records where node B has only a right child D.")
    print("  In naive export formats, D reopens on the wrong branch (left child) or fails.")
    print("  Our system preserves exact branch topology losslessly.\n")

    # Construct the exact tree from the problem prompt:
    # A with left child B and right child C; B has right child D.
    illustrative_root = TreeNode(
        "A",
        left=TreeNode("B", left=None, right=TreeNode("D")),
        right=TreeNode("C"),
    )
    illustrative_tree = BinaryTree(illustrative_root)

    print("Original Illustrative Tree Structure:")
    print(TreeVisualizer.render_tree(illustrative_tree, show_empty_slots=True))
    print(f"Original Preorder: {illustrative_tree.preorder()}")
    print(f"Original Inorder : {illustrative_tree.inorder()}")

    # Export, clear memory, restore
    text_ill = TreeSerializer.serialize(illustrative_tree, style="indented")
    del illustrative_tree
    restored_ill, _ = TreeSerializer.deserialize(text_ill)

    print("\nRestored Illustrative Tree Structure (from saved text alone):")
    print(TreeVisualizer.render_tree(restored_ill, show_empty_slots=True))
    print(f"Restored Preorder: {restored_ill.preorder()} (Expected: ['A', 'B', 'D', 'C'])")
    print(f"Restored Inorder : {restored_ill.inorder()} (Expected: ['B', 'D', 'A', 'C'])")
    assert restored_ill.preorder() == ["A", "B", "D", "C"]
    assert restored_ill.inorder() == ["B", "D", "A", "C"]
    assert restored_ill.root.left.left is None
    assert restored_ill.root.left.right.label == "D"
    print(">> Illustrative Example Verification: 100% MATCH! Missing left child of B preserved.\n")

    # -------------------------------------------------------------------------
    # PART 2: Unseen Historical Tree Export, In-Memory Clear & Shape Verification
    # -------------------------------------------------------------------------
    print(section_div)
    print("[PART 2: UNSEEN HISTORICAL TREE - EXPORT, PURGE & RECOVERY]".center(78))
    print(section_div)

    # Construct an unseen historical tree (House of Tudor Succession & Lineage)
    # Testing:
    # - Root: Henry VII
    # - Left: Arthur (Prince of Wales) -> No children (leaf)
    # - Right: Henry VIII
    #          -> Left: Mary I (no children)
    #          -> Right: Elizabeth I
    #                    -> Left: None (absent left branch!)
    #                    -> Right: Edward VI
    unseen_tree = BinaryTree(
        TreeNode(
            "Henry VII",
            left=TreeNode("Arthur, Prince of Wales"),
            right=TreeNode(
                "Henry VIII",
                left=TreeNode("Mary I"),
                right=TreeNode(
                    "Elizabeth I",
                    left=None,
                    right=TreeNode("Edward VI"),
                ),
            ),
        )
    )

    print("\n1. Original Unseen Tree Display:")
    print(TreeVisualizer.render_tree(unseen_tree, show_empty_slots=True))
    print(f"Preorder Traversal: {unseen_tree.preorder()}")
    print(f"Inorder Traversal : {unseen_tree.inorder()}")

    # Export tree to text
    print("\n2. Exporting tree to documented text format (MTAF v1.0)...")
    archive_text = TreeSerializer.serialize(
        unseen_tree,
        style="indented",
        description="Royal Tudor Historical Relationship Record",
    )
    print("Saved Text File Contents:\n")
    print(archive_text)

    # Recreate baseline copy for side-by-side audit before deleting original
    baseline_copy = unseen_tree.clone()

    # Clear in-memory object completely
    print("\n3. Clearing in-memory tree object completely...")
    del unseen_tree
    unseen_tree = None
    print(f"In-memory object cleared (unseen_tree is {unseen_tree}).")

    # Reconstruct from text alone
    print("\n4. Restoring tree from saved text alone...")
    recovered_tree, metadata = TreeSerializer.deserialize(archive_text, verify_checksum=True)
    print("Tree reconstructed successfully!")
    print(f"Parsed Metadata: {metadata}")

    # Side-by-side comparison
    print("\n5. Before & After Side-by-Side View:")
    print(TreeVisualizer.render_side_by_side(baseline_copy, recovered_tree, "ORIGINAL (BEFORE PURGE)", "RESTORED (FROM TEXT)"))

    # Full traversal and integrity comparison table
    print("\n6. Formal Verification & Traversal Audit Report:")
    report = TreeVisualizer.comparison_report(baseline_copy, recovered_tree)
    print(report)

    # -------------------------------------------------------------------------
    # PART 3: Damaged & Malformed Export Rejection
    # -------------------------------------------------------------------------
    print("\n" + section_div)
    print("[PART 3: DETECTION & REJECTION OF DAMAGED EXPORTS]".center(78))
    print(section_div)

    damaged_test_cases = [
        (
            "Damaged Case 1: Incomplete / Truncated Export Data",
            "Simulates network drop or truncated disk write where a node is missing its children.",
            """# MUSEUM-TREE-ARCHIVE-V1
# NODES: 4
[ROOT] "Henry VII"
  [L] "Arthur, Prince of Wales"
    [L] #
    [R] #
  [R] "Henry VIII"
    [L] "Mary I"
""",
        ),
        (
            "Damaged Case 2: Bit-Flip / Tampered Content (Checksum Mismatch)",
            "Simulates unauthorized edit or storage bit-flip where node label was modified.",
            archive_text.replace('"Edward VI"', '"Impostor Heir"'),
        ),
        (
            "Damaged Case 3: Inverted Branch Qualifier ([R] where [L] expected)",
            "Simulates corrupted branch indicator violating binary tree arity.",
            """# MUSEUM-TREE-ARCHIVE-V1
[ROOT] "Henry VII"
  [R] "InvalidFirstChild"
    [L] #
    [R] #
""",
        ),
        (
            "Damaged Case 4: Extraneous Trailing Tokens (Ghost Nodes)",
            "Simulates file append contamination with orphan tokens after tree closure.",
            archive_text + '\n[ROOT] "GhostNode" [L] # [R] #',
        ),
        (
            "Damaged Case 5: Syntax Error (Unclosed String Literal)",
            "Simulates corrupted syntax with unclosed quotes.",
            """# MUSEUM-TREE-ARCHIVE-V1
[ROOT] "Unterminated Label Name
  [L] #
  [R] #
""",
        ),
    ]

    for title, desc, bad_data in damaged_test_cases:
        print(f"\n--> {title}")
        print(f"    Scenario: {desc}")
        try:
            TreeSerializer.deserialize(bad_data, verify_checksum=True)
            print("    [FAILURE] Damaged input was mistakenly accepted!")
            sys.exit(1)
        except TreeArchivalError as exc:
            print(f"    [SUCCESSFULLY REJECTED]")
            print(f"    Exception Class : {exc.__class__.__name__}")
            print(f"    Diagnostic Message: {exc}")

    print("\n" + divider)
    print("  ALL DEMONSTRATION REQUIREMENTS MET AND VERIFIED SUCCESSFULLY  ".center(78))
    print(divider)


if __name__ == "__main__":
    main()
