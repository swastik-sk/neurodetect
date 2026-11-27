# Museum Tree Archival Format (MTAF v1.0) Specification

## 1. Executive Summary & Problem Domain

The **Museum Tree Archiving and Recovery System** addresses the historical preservation bug known as **"The Vanishing Family Trees"**.

### 1.1 The Root Cause of the Legacy Bug
In standard computer science curricula, trees are often reconstructed from paired traversals (such as **Preorder + Inorder**). However, for historical relationship records, legacy naive export formats suffered from severe fatal flaws:
1. **Branch Asymmetry Ambiguity**:
   When a person has only a right-branch descendant (e.g. child from a second lineage or right-hand spouse) and no left-branch descendant, flat traversals fail to record the missing left branch. When re-imported, the right child is mistakenly attached to the empty left branch!
2. **Duplicate Identity Collisions**:
   Historical family trees frequently feature repeated names across generations (e.g., multiple kings named *Henry*, *George*, or *Louis*). Standard Preorder + Inorder reconstruction algorithms mathematically require **strictly unique keys**. On trees with duplicate labels, key collisions corrupt the tree shape or cause infinite loops.
3. **Implicit Structure Collapse**:
   Export formats without explicit null markers (`#`) lose arity information, leading to collapsed parent-child links when moving records between systems.

### 1.2 The Solution
**MTAF v1.0** defines an unambiguous, lossless serialization grammar combining:
- **Explicit null markers (`#`)** that preserve absent left and right child positions.
- **Explicit branch qualifiers (`[ROOT]`, `[L]`, `[R]`)** ensuring validation and human readability.
- **Quoted string literals** with C-style escaping (`\"`, `\\`, `\n`, `\t`).
- **Cryptographic/CRC32 integrity checksums** preventing silent bit-rot, truncation, or tampering.
- **Iterative $O(N)$ non-recursive parsers** capable of handling trees up to and beyond 2,000 nodes without Python stack overflow.

---

## 2. Mathematical Proof of Lossless Recovery

Let $T$ be a binary tree with $N$ nodes.

### Theorem
*A preorder traversal where every empty child pointer is encoded with a designated null marker `#` unambiguously reconstructs the exact topology and node placement of $T$, even when node labels are identical.*

### Proof
1. Every node in a binary tree has exactly two child slots: `left` and `right`.
2. A binary tree with $N$ nodes has $2N$ total child pointers.
3. Since each of the $N - 1$ non-root nodes has exactly one incoming parent edge, exactly $(N - 1)$ child pointers point to real nodes.
4. Therefore, the number of empty (null) child pointers is:
   $$\text{Null Pointers} = 2N - (N - 1) = N + 1$$
5. The serialized stream contains exactly $N$ node label tokens and $N + 1$ null marker tokens (`#`). Total token count is:
   $$\text{Total Tokens} = 2N + 1$$
6. Using a deterministic pushdown automaton (stack), each node label pushes two expected slots (`left`, then `right`). Each subsequent token satisfies the top-of-stack slot. When a slot receives `#`, the branch is set to `None`. When it receives a label, a new node is attached and pushes its own two slots.
7. Because every branch is accounted for in preorder sequence, the reconstruction has a bijective mapping to the original binary tree shape. $\blacksquare$

---

## 3. Formal EBNF Grammar

```ebnf
ArchiveFile       ::= MagicHeader EOL MetadataBlock* Payload EOL?

MagicHeader       ::= '# MUSEUM-TREE-ARCHIVE-V1'
MetadataBlock     ::= '# ' MetaKey ':' [ \t]* MetaValue EOL
MetaKey           ::= 'NODES' | 'HEIGHT' | 'CHECKSUM' | 'CREATED' | 'DESCRIPTION'
MetaValue         ::= [^\r\n]+

Payload           ::= EmptyTree | NodeRecord
EmptyTree         ::= ( BranchTag? '#' )
NodeRecord        ::= BranchTag? NodeLabel LeftChild RightChild

LeftChild         ::= BranchTag? ( '#' | NodeRecord )
RightChild        ::= BranchTag? ( '#' | NodeRecord )

BranchTag         ::= '[ROOT]' | '[L]' | '[R]'
NodeLabel         ::= QuotedString | SafeBareString
QuotedString      ::= '"' ( [^"\\\r\n] | EscapeSequence )* '"'
EscapeSequence    ::= '\\' ( '"' | '\\' | 'n' | 't' | '/' )
SafeBareString    ::= [a-zA-Z0-9_\-\.\:\@\+]+
EOL               ::= '\r'? '\n'
```

---

## 4. Archive Layout & Syntax Rules

### 4.1 Header & Metadata Lines
Every MTAF file starts with the mandatory magic string:
```text
# MUSEUM-TREE-ARCHIVE-V1
```
Followed by optional or required metadata comments:
- `# NODES: <int>`: Total number of non-null nodes in the tree.
- `# HEIGHT: <int>`: Maximum depth of the tree.
- `# CHECKSUM: <8-char hex>`: CRC32 checksum computed across normalized token payload.
- `# CREATED: <ISO8601 timestamp>`: UTC creation timestamp.
- `# DESCRIPTION: <string>`: Curatorial notes.

### 4.2 Branch Qualifiers & Indentation
- `[ROOT]`: Indicates the tree root.
- `[L]`: Explicitly marks the left child branch of the enclosing parent node.
- `[R]`: Explicitly marks the right child branch of the enclosing parent node.
- `#`: Explicitly denotes an absent (empty) branch position.

Indentation (2 spaces per level) is standard for human inspection, but tokens may also appear on a single line (compact format). Whitespace outside quoted strings is treated as token delimiters.

---

## 5. Concrete Examples

### 5.1 The Illustrative Problem Benchmark
- Node `A` has left child `B` and right child `C`.
- Node `B` has **no left child** and right child `D`.
- Nodes `C` and `D` are leaves.

#### Visual Hierarchy View:
```text
A [ROOT]
├── [L] B
│   ├── [L] ∅ (empty)
│   └── [R] D
└── [R] C
```

#### MTAF v1.0 Exported File:
```text
# MUSEUM-TREE-ARCHIVE-V1
# NODES: 4
# HEIGHT: 3
# CHECKSUM: fd62c18d
# CREATED: 2026-11-26T04:41:53.786939+00:00
# DESCRIPTION: Illustrative museum benchmark tree
[ROOT] "A"
  [L] "B"
    [L] #
    [R] "D"
      [L] #
      [R] #
  [R] "C"
    [L] #
    [R] #
```

#### Traversal Verification:
- **Preorder**: `['A', 'B', 'D', 'C']`
- **Inorder**: `['B', 'D', 'A', 'C']`
- **Postorder**: `['D', 'B', 'C', 'A']`

---

## 6. Error Detection and Diagnostic Matrix

| Error Class | Trigger Condition | Diagnostic Message Example |
| :--- | :--- | :--- |
| `HeaderError` | Missing `# MUSEUM-TREE-ARCHIVE-V1` on line 1 | `Missing or invalid archive magic header. Expected '# MUSEUM-TREE-ARCHIVE-V1'` |
| `ChecksumMismatchError` | Byte tampering, label modification, or disk bit-flip | `Integrity check failed! Archive checksum mismatch: expected 'fd62c18d', computed '9a31bc02'` |
| `NodeCountMismatchError` | Header declares $N$ nodes but parser finds $M \ne N$ | `Node count mismatch: header declared 4 nodes, but recovered 3 nodes.` |
| `IncompleteTreeError` | Truncated network stream or file ending prematurely | `Export data is incomplete: node 'B' is missing its right child branch. [Line 5, Col 12]` |
| `TrailingDataError` | Extraneous tokens found after tree root closure | `Extraneous token 'OrphanNode' found after entire tree was reconstructed [Line 12, Col 4]` |
| `BranchTagMismatchError` | `[R]` encountered where `[L]` expected for parent | `Branch tag mismatch for parent 'B': expected [L] for L-child, found [R]` |
| `FormatSyntaxError` | Unterminated quote or illegal character | `Unterminated quoted string literal [Line 4, Col 10]` |

---

## 7. Developer Quickstart & CLI Reference

### 7.1 Python API
```python
from museum_tree import BinaryTree, TreeNode, TreeSerializer, TreeVisualizer

# 1. Construct
root = TreeNode("A", left=TreeNode("B", None, TreeNode("D")), right=TreeNode("C"))
tree = BinaryTree(root)

# 2. Export
saved_text = TreeSerializer.serialize(tree, style="indented")

# 3. Restore
recovered_tree, metadata = TreeSerializer.deserialize(saved_text)

# 4. Compare
print(TreeVisualizer.comparison_report(tree, recovered_tree))
```

### 7.2 CLI Commands
```bash
# Run the complete demonstration suite
python demo.py

# Export a sample tree
python -m museum_tree.cli export --sample illustrative -o record.mtaf

# Restore and inspect
python -m museum_tree.cli restore -i record.mtaf --report

# Verify checksum and structural integrity
python -m museum_tree.cli verify -i record.mtaf
```
