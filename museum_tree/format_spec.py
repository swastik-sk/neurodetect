"""Format specification and constants for Museum Tree Archival Format (MTAF v1.0).

This module defines format constants, tokens, and metadata conventions.
"""

# Magic header string required at line 1 of every valid archive
MAGIC_HEADER = "# MUSEUM-TREE-ARCHIVE-V1"

# Supported format versions
SUPPORTED_VERSIONS = ("1.0", "1")

# Standard token literals
TOKEN_NULL = "#"
TOKEN_BRANCH_ROOT = "[ROOT]"
TOKEN_BRANCH_LEFT = "[L]"
TOKEN_BRANCH_RIGHT = "[R]"

# Metadata keys
META_NODES = "NODES"
META_HEIGHT = "HEIGHT"
META_CHECKSUM = "CHECKSUM"
META_FORMAT = "FORMAT"
META_CREATED = "CREATED"
META_DESCRIPTION = "DESCRIPTION"

# Grammar Specification in EBNF:
# -------------------------------------------------------------
# ArchiveFile   ::= HeaderLine MetadataLines* Payload
# HeaderLine    ::= '# MUSEUM-TREE-ARCHIVE-V1' EOL
# MetadataLines ::= '# ' MetaKey ':' MetaValue EOL
# Payload       ::= EmptyTree | NodeRecord
# EmptyTree     ::= ('[ROOT]' | '') '#'
# NodeRecord    ::= ('[ROOT]' | '') NodeLabel LeftChild RightChild
# LeftChild     ::= ('[L]' | '') ( '#' | NodeRecord )
# RightChild    ::= ('[R]' | '') ( '#' | NodeRecord )
# NodeLabel     ::= QuotedString | SafeBareString
# QuotedString  ::= '"' ( [^"\\] | '\\' . )* '"'
# SafeBareString::= [a-zA-Z0-9_\-]+
