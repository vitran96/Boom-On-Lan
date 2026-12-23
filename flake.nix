{
  description = "Boom-On-Lan: pinned Godot 4 toolchain and reverse-engineering tools";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";

  outputs = { nixpkgs, ... }:
    let
      pkgs = nixpkgs.legacyPackages.x86_64-linux;
      godot = pkgs.godotPackages_4_7;
    in
    {
      # No `nix build` package: Client/Assets is git-ignored, so a sandboxed build could not see it.
      devShells.x86_64-linux.default = pkgs.mkShellNoCC {
        packages = [ godot.godot ];
        GODOT = pkgs.lib.getExe godot.godot;
        GODOT_TEMPLATES = "${godot.export-templates-bin}/share/godot/export_templates";
      };

      # `nix develop .#re`: tools to inspect the original client in out/.
      devShells.x86_64-linux.re = pkgs.mkShellNoCC {
        packages = [ pkgs.ghidra pkgs.wineWow64Packages.stable ];
        _JAVA_AWT_WM_NONREPARENTING = "1"; # Ghidra shows blank windows on tiling compositors without it
        shellHook = ''
          export WINEPREFIX="$(git rev-parse --show-toplevel)/out/.wine"
          mkdir -p "$WINEPREFIX"
        '';
      };
    };
}
