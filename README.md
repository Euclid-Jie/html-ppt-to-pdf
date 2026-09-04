# HTML PPT to PDF Skill

将本地 HTML 幻灯片可靠导出为分页正确的 16:9 PDF，并生成逐页预览图用于视觉核验。

这个 skill 主要解决 Chromium 打印 HTML-PPT 时的三个常见问题：

- `.deck { height: 100vh; overflow: hidden }` 导致多页幻灯片只输出第一页。
- 1920x1080 画布直接打印到 13.333333x7.5 英寸页面时，CSS 像素映射不一致导致右侧和底部被裁切。
- 编辑器或 overview 运行时复制 `.slide` 节点，导致幻灯片页数误判。

## 适用范围

- 输入为本地 `.html` 文件。
- 主体结构为 `.deck > .slide`。
- 幻灯片为 16:9，默认设计画布为 1920x1080。

它不用于 PPTX 文件，也不用于普通的长网页转 PDF。

## 安装

发布到 GitHub 后，可通过 Skills CLI 安装：

```bash
npx skills add https://github.com/Euclid-Jie/html-ppt-to-pdf
```

也可以直接克隆到 agent 的技能目录：

```powershell
git clone https://github.com/Euclid-Jie/html-ppt-to-pdf "$env:USERPROFILE\.workbuddy\skills\html-ppt-to-pdf"
```

Codex 的常见安装目录为：

```text
~/.codex/skills/html-ppt-to-pdf
```

WorkBuddy 的常见安装目录为：

```text
~/.workbuddy/skills/html-ppt-to-pdf
```

## 依赖

- Node.js 20 或更高版本。
- Playwright；如果 agent 已提供 bundled Playwright，脚本会自动发现。
- Chrome、Edge 或 Playwright Chromium。
- Python 3.9 或更高版本。
- `pypdf`、`Pillow` 和 Poppler 的 `pdftoppm`。

独立安装依赖：

```bash
npm install
python -m pip install -r requirements.txt
npx playwright install chromium
```

系统已安装 Chrome 或 Edge 时，最后一条通常可以省略。

## 使用

让 agent 调用 skill：

```text
使用 $html-ppt-to-pdf 把这个 HTML 幻灯片导出为 PDF，并逐页检查是否裁切。
```

也可以直接运行导出脚本：

```powershell
node scripts\export_html_ppt_to_pdf.mjs input.html output.pdf
python scripts\verify_pdf.py output.pdf --expected-pages 10 --render-dir tmp\pdf-qa
```

如果源文件按 1280x720 设计：

```powershell
node scripts\export_html_ppt_to_pdf.mjs input.html output.pdf --width 1280 --height 720
```

核验脚本会输出 PDF 页数、页面尺寸、每页文本字符数，并生成 `contact-*.png`。最终仍需逐张查看这些拼图；结构检查不能替代视觉检查。

## 开发与测试

```powershell
node --check scripts\export_html_ppt_to_pdf.mjs
python -m py_compile scripts\verify_pdf.py
node scripts\export_html_ppt_to_pdf.mjs tests\fixtures\two-slide.html tmp\test.pdf
python scripts\verify_pdf.py tmp\test.pdf --expected-pages 2 --render-dir tmp\qa
```

GitHub Actions 会在 Ubuntu 上安装 Chromium、导出两页测试 deck，并校验 PDF 页数和 16:9 页面尺寸。

## License

[MIT](LICENSE)
