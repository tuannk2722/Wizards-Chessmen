# Skill cục bộ

Bắt đầu với [chess-task](skills/chess-task/SKILL.md) và [quy tắc gốc](../AGENTS.md). Chọn theo phần việc thật, chỉ đọc sâu chuyên môn cần dùng. Skill hỗ trợ thực hiện. Hợp đồng, mã yêu cầu và phạm vi trong [SPEC](../docs/SPEC.md) ưu tiên hơn ví dụ về tên clip, rig, NLA, tốc độ khung hay công nghệ.

| Việc | Skill nên tra khi có |
|---|---|
| Blender | `blender-director` rồi `character-artist`, `prop-artist`, `rigging`, `materials` hoặc `cloth-sim` theo nội dung |
| Chuyển động và chuyển rig | `animation`, `rigging`, `camera-cinematography`, `physics-sim` khi phù hợp |
| Kiểm và xuất | `qa-review`, `export-pipeline`, `asset-optimization` |
| Web và game | `threejs-game-director` rồi `threejs-gameplay-systems`, `threejs-game-ui-designer`, `threejs-debug-profiler`, `threejs-qa-release` hoặc skill âm thanh, đồ họa, hiệu ứng |

## Khôi phục trên máy mới

Git giữ `chess-task`. Các gói bên thứ ba nằm ngoài Git, giữ giấy phép MIT của tác giả. Chỉ phục hồi phần thiếu, kiểm nguồn, quyền và thư mục đích trước. Dùng PowerShell từ gốc với máy có kho cũ và trình cài skill tương ứng.

~~~powershell
$archive = "D:\Wizard's Chess"
Copy-Item -LiteralPath "$archive/.agents/skills/blender-skills" -Destination .agents/skills/blender-skills -Recurse
$repo = 'majidmanzarpour/threejs-game-skills'
$rev = 'def2d5b2525bde4cfc1a4f4be33049f7a09c60c9'
$skills = (Invoke-RestMethod "https://api.github.com/repos/$repo/contents/skills?ref=$rev").path
python "$HOME/.codex/skills/.system/skill-installer/scripts/install-skill-from-github.py" --repo $repo --ref $rev --dest .agents/skills --path $skills
Invoke-WebRequest -UseBasicParsing "https://raw.githubusercontent.com/$repo/$rev/LICENSE" -OutFile .agents/skills/threejs-LICENSE
~~~

Nguồn Blender là thư mục đã theo dõi tại commit `ab5e07a` của dự án cũ. Dùng `blender-director` để chọn chuyên môn cho từng bước. Với [Three.js Game Skills](https://github.com/majidmanzarpour/threejs-game-skills) bắt đầu từ `threejs-game-director`. Quyết định và phạm vi của chủ dự án có ưu tiên cao hơn cấu hình ví dụ trong skill.
