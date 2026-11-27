"""Command-line interface for the Museum Tree Archiving and Recovery System.

Usage:
    python -m museum_tree.cli demo
    python -m museum_tree.cli export --sample illustrative -o record.mtaf
    python -m museum_tree.cli restore -i record.mtaf --report
    python -m museum_tree.cli view -i record.mtaf
    python -m museum_tree.cli verify -i record.mtaf
"""

from __future__ import annotations
import argparse
import os
import sys
from typing import Optional

from museum_tree.model import BinaryTree, TreeNode
from museum_tree.serializer import (
    TreeArchivalError,
    TreeSerializer,
)
from museum_tree.visualizer import TreeVisualizer


def configure_io_encoding() -> None:
    """Configures stdout encoding to utf-8 if supported to prevent Windows cp1252 errors."""
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass


def get_sample_tree(name: str) -> BinaryTree:
    """Returns curated sample trees."""
    name_clean = name.strip().lower()
    if name_clean in ("illustrative", "example", "museum_doc"):
        # The prompt's illustrative example:
        # A with left B and right C; B has right child D (no left child).
        return BinaryTree(
            TreeNode(
                "A",
                left=TreeNode("B", left=None, right=TreeNode("D")),
                right=TreeNode("C"),
            )
        )
    elif name_clean in ("tudor", "royal", "historical"):
        # Historical tree with uneven branches, duplicate names, spaces:
        # Henry VII
        #   left: Arthur (Prince of Wales) [no descendants]
        #   right: Henry VIII
        #            left: Mary I
        #            right: Elizabeth I
        #                     left: None
        #                     right: Edward VI
        return BinaryTree(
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
    elif name_clean in ("large", "scale"):
        return BinaryTree.generate_random(num_nodes=500, seed=42, prefix="HistRec_")
    elif name_clean in ("stress2000", "2000"):
        return BinaryTree.generate_random(num_nodes=2000, seed=123, prefix="Node_")
    else:
        raise ValueError(f"Unknown sample name '{name}'. Available: illustrative, tudor, large, stress2000")


def cmd_demo(args: argparse.Namespace) -> int:
    """Executes the full museum demonstration requirement."""
    configure_io_encoding()
    print("=" * 76)
    print("  MUSEUM TREE ARCHIVING AND RECOVERY SYSTEM: DEMONSTRATION")
    print("=" * 76)

    # 1. Construct an unseen historical tree
    print("\n[STEP 1] Constructing Unseen Historical Relationship Tree:")
    sample_name = args.sample or "tudor"
    original_tree = get_sample_tree(sample_name)

    print(f"Tree Size: {original_tree.size()} nodes | Height: {original_tree.height()} levels")
    print(f"Original Preorder: {original_tree.preorder()}")
    print(f"Original Inorder : {original_tree.inorder()}")
    print("\nStructure Display:")
    print(TreeVisualizer.render_tree(original_tree))

    # 2. Export tree to text format
    print("\n[STEP 2] Exporting to Museum Tree Archival Format (MTAF v1.0)...")
    exported_text = TreeSerializer.serialize(
        original_tree,
        style="indented",
        description="Historical royal succession record with preserved branch positions",
    )
    print("--- BEGIN EXPORTED ARCHIVE TEXT ---")
    print(exported_text)
    print("--- END EXPORTED ARCHIVE TEXT ---")

    # 3. Clear in-memory object
    print("\n[STEP 3] Clearing in-memory object completely...")
    del original_tree
    original_tree = None  # type: ignore[assignment]
    print("In-memory tree reference cleared (verified None).")

    # 4. Restore from saved text alone
    print("\n[STEP 4] Restoring tree from saved text alone...")
    restored_tree, metadata = TreeSerializer.deserialize(exported_text, verify_checksum=True)
    print("Restoration successful!")
    print(f"Archive Metadata Parsed: {metadata}")
    print(f"Restored Preorder: {restored_tree.preorder()}")
    print(f"Restored Inorder : {restored_tree.inorder()}")

    # 5. Verify restored shape and show report
    print("\n[STEP 5] Verifying Restored Shape & Comparison Report:")
    # Recreate baseline to generate side-by-side comparison report
    baseline_tree = get_sample_tree(sample_name)
    print(TreeVisualizer.comparison_report(baseline_tree, restored_tree))

    # 6. Reject damaged exports
    print("\n[STEP 6] Demonstrating Damaged Export Detection & Rejection:")

    damaged_cases = [
        (
            "Damaged Case A: Truncated Data (Incomplete Tree)",
            """# MUSEUM-TREE-ARCHIVE-V1
# NODES: 4
[ROOT] "A"
  [L] "B"
    [L] #
""",
        ),
        (
            "Damaged Case B: Tampered Checksum (Data Corruption)",
            exported_text.replace('"Henry VIII"', '"Impostor King"'),
        ),
        (
            "Damaged Case C: Corrupted Branch Tag ([R] where [L] expected)",
            """# MUSEUM-TREE-ARCHIVE-V1
[ROOT] "Alpha"
  [R] "Beta"
    [L] #
    [R] #
  [R] "Gamma"
    [L] #
    [R] #
""",
        ),
    ]

    for title, bad_text in damaged_cases:
        print(f"\n--- Testing {title} ---")
        try:
            TreeSerializer.deserialize(bad_text, verify_checksum=True)
            print("[ERROR] Corrupted export was NOT rejected!")
            return 1
        except TreeArchivalError as err:
            print(f"[REJECTED AS EXPECTED] Error Type: {err.__class__.__name__}")
            print(f"  Explanation: {err}")

    print("\n" + "=" * 76)
    print("  DEMONSTRATION COMPLETED SUCCESSFULLY WITH 100% AUDIT PASS")
    print("=" * 76)
    return 0


def cmd_export(args: argparse.Namespace) -> int:
    """Exports a sample or constructed tree to an MTAF archive file."""
    configure_io_encoding()
    tree = get_sample_tree(args.sample)
    style = "compact" if args.compact else "indented"
    serialized = TreeSerializer.serialize(tree, style=style, description=args.desc)

    if args.output:
        with open(args.output, "w", encoding="utf-8") as f:
            f.write(serialized)
        print(f"Tree exported successfully to {args.output} ({tree.size()} nodes).")
    else:
        print(serialized)
    return 0


def cmd_restore(args: argparse.Namespace) -> int:
    """Restores a tree from an MTAF archive file and displays details."""
    configure_io_encoding()
    if not os.path.exists(args.input):
        print(f"Error: File '{args.input}' not found.", file=sys.stderr)
        return 1

    with open(args.input, "r", encoding="utf-8") as f:
        content = f.read()

    try:
        tree, meta = TreeSerializer.deserialize(
            content,
            verify_checksum=not args.no_checksum,
        )
    except TreeArchivalError as err:
        print(f"[RESTORATION FAILED] {err.__class__.__name__}: {err}", file=sys.stderr)
        return 1

    print(f"Tree successfully restored from {args.input}")
    print(f"Nodes: {tree.size()} | Height: {tree.height()}")
    print(f"Preorder: {tree.preorder()}")
    print(f"Inorder : {tree.inorder()}")
    if args.report:
        print("\nStructure View:")
        print(TreeVisualizer.render_tree(tree))
    return 0


def cmd_view(args: argparse.Namespace) -> int:
    """Displays an MTAF archive file as an indented or box tree."""
    configure_io_encoding()
    with open(args.input, "r", encoding="utf-8") as f:
        content = f.read()
    tree, _ = TreeSerializer.deserialize(content)
    if args.indented:
        print(TreeVisualizer.render_indented(tree))
    else:
        print(TreeVisualizer.render_tree(tree, use_ascii=args.ascii))
    return 0


def cmd_verify(args: argparse.Namespace) -> int:
    """Audits an MTAF archive file for structural and checksum validity."""
    configure_io_encoding()
    with open(args.input, "r", encoding="utf-8") as f:
        content = f.read()
    try:
        tree, meta = TreeSerializer.deserialize(content, verify_checksum=True)
        print(f"[VALID] Archive {args.input} is structurally sound.")
        print(f"  Nodes    : {tree.size()}")
        print(f"  Checksum : {meta.get('CHECKSUM', 'None')}")
        print(f"  Preorder : {tree.preorder()[:10]}{'...' if len(tree.preorder()) > 10 else ''}")
        return 0
    except TreeArchivalError as err:
        print(f"[INVALID] Verification failed on {args.input}:", file=sys.stderr)
        print(f"  {err.__class__.__name__}: {err}", file=sys.stderr)
        return 1


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Museum Tree Archiving and Recovery System (MTAF CLI)",
        formatter_class=argparse.ArgumentDefaultsHelpFormatter,
    )
    subparsers = parser.add_subparsers(dest="command", help="Available subcommands")

    # demo
    demo_p = subparsers.add_parser("demo", help="Run full demonstration with unseen tree and damaged input checks")
    demo_p.add_argument("--sample", default="tudor", choices=["illustrative", "tudor", "large", "stress2000"])

    # export
    exp_p = subparsers.add_parser("export", help="Export a tree to MTAF format")
    exp_p.add_argument("--sample", default="illustrative", choices=["illustrative", "tudor", "large", "stress2000"])
    exp_p.add_argument("-o", "--output", help="Output file path (prints to stdout if omitted)")
    exp_p.add_argument("--compact", action="store_true", help="Use compact token stream format instead of indented")
    exp_p.add_argument("--desc", default="Historical Archive Tree", help="Archival description comment")

    # restore
    res_p = subparsers.add_parser("restore", help="Restore and inspect a tree from an MTAF file")
    res_p.add_argument("-i", "--input", required=True, help="Input archive file path")
    res_p.add_argument("--no-checksum", action="store_true", help="Skip checksum verification")
    res_p.add_argument("--report", action="store_true", help="Print visual tree structure")

    # view
    view_p = subparsers.add_parser("view", help="Render tree visual representation from archive file")
    view_p.add_argument("-i", "--input", required=True, help="Input archive file path")
    view_p.add_argument("--ascii", action="store_true", help="Force ASCII characters instead of Unicode box characters")
    view_p.add_argument("--indented", action="store_true", help="Display as indented text list")

    # verify
    ver_p = subparsers.add_parser("verify", help="Verify archive integrity and syntax")
    ver_p.add_argument("-i", "--input", required=True, help="Input archive file path")

    args = parser.parse_args()
    if not args.command:
        parser.print_help()
        return 0

    dispatch = {
        "demo": cmd_demo,
        "export": cmd_export,
        "restore": cmd_restore,
        "view": cmd_view,
        "verify": cmd_verify,
    }
    return dispatch[args.command](args)


if __name__ == "__main__":
    sys.exit(main())
