# Map layer intake audit — 2026-12-10

Branch: `feature/web-radar-pc-phone-sync`

This intake records ten user-supplied floor images found in the project Library on 2026-12-10. The files are staged in a local import package for review; this commit records their inventory and does **not** claim that image binaries have been added to the application bundle.

## Inventory

| Map / building | Floor | Image | Dimensions | Calibration |
|---|---:|---|---:|---|
| AZ3 nuclear plant / Building 1 | 1F | `AZ3核电站_1栋1F_AI4x(1).webp` | 1317×1536 | PENDING |
| AZ3 nuclear plant / Building 1 | 2F | `AZ3核电站_1栋2F_AI4x(1).webp` | 1536×625 | PENDING |
| AZ3 nuclear plant / Building 1 | 3F | `AZ3核电站_1栋3F_AI4x(1).webp` | 937×1536 | PENDING |
| Longbow Valley | 1F | `长弓溪谷_1F_AI4x(1).webp` | 1372×1536 | PENDING |
| Longbow Valley | 2F | `长弓溪谷_2F_AI4x(1).webp` | 1370×1536 | PENDING |
| Longbow Radar Station | B1 | `长弓溪谷雷达站_B1_AI4x(1).webp` | 1536×1494 | PENDING |
| Longbow Radar Station | 1F | `长弓溪谷雷达站_1F_AI4x(1).webp` | 1536×911 | PENDING |
| Longbow Radar Station | 2F | `长弓溪谷雷达站_2F_AI4x(1).webp` | 1182×1536 | PENDING |
| Longbow Radar Station | 3F | `长弓溪谷雷达站_3F_AI4x(1).webp` | 1268×1536 | PENDING |
| Longbow Radar Station | 4F | `长弓溪谷雷达站_4F_AI4x(1).webp` | 1028×1536 | PENDING |

## Integrity hashes

SHA-256 values below identify the exact staged source files.

- AZ3 1F: `2586cb8dc4f3c36c5493a083d62c9c77dec6a70047b312268cff039399cdff42`
- AZ3 2F: `41aab4a45afacd36912e415f56de0cabcedcc139f6f5ec5316e32ffb7c07f183`
- AZ3 3F: `004b0c9ecce00e83e9015399fcb3847665419607bd8410128349e722f089812a`
- Longbow 1F: `41d0804d004fed65974671027f0d2309b1c1d30735a92691c2d07fd7c10207a5`
- Longbow 2F: `a5453d2b1561ecc9fe1a2266d053375e15aed621dde41d6c25b11a856b05ff74`
- Radar Station B1: `45c076d38cc1f2847e41258bc83b0d38895fa8bfcc6c4b51231dda103fc93ee4`
- Radar Station 1F: `f0bed205d38f5fadbeeee8d475aba37e4c27c0298f15d11a5b86c95b23672351`
- Radar Station 2F: `2a52011f33f8331f8d38e4ac77a4c1fe27404ea0eb51c58e426535cccfb9143b`
- Radar Station 3F: `69725d21126533c1797a10c4dce02877dbc0ab5b3176b031012861acb7ef8501`
- Radar Station 4F: `fd777c30abe195c34334c4849cd3bf11d303ea7fad8460afc9bf636b4f80d9ff`

## Data integrity rules

- Treat each floor as a separate image layer; never mix coordinates between floors.
- Keep all layers `PENDING` until image calibration anchors are verified.
- Do not infer loot coordinates, player world coordinates, or walkable route edges from the image alone.
- After calibration, each point must retain its source, floor, image version, evidence grade, and refresh semantics.
- The four additional images mentioned by the user are still outstanding and should be appended to this inventory when received.
