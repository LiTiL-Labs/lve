import Lake
open Lake DSL

package «lve-perimeter» where
  leanOptions := #[⟨`autoImplicit, false⟩, ⟨`warningAsError, true⟩]

@[default_target]
lean_lib LVE
