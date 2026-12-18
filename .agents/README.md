# Skill cục bộ

Dùng `chess-task` cho quy trình và hồ sơ nghiệm thu. Các gói bên thứ ba cài tại đây, ngoài Git, giữ giấy phép MIT của tác giả. Để phục hồi trên máy mới, chạy từ gốc trong PowerShell.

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
