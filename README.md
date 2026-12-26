<div align="center">

# HTML PPT to PDF Skill

**面向 AI Agent 的本地 HTML 幻灯片 → 16:9 精准分页 PDF 导出与视觉核验技能**

[![CI](https://github.com/Euclid-Jie/html-ppt-to-pdf/actions/workflows/test.yml/badge.svg)](https://github.com/Euclid-Jie/html-ppt-to-pdf/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![Python](https://img.shields.io/badge/Python-3.9%2B-3776AB?logo=python&logoColor=white)](https://www.python.org)
[![Agent Skill](https://img.shields.io/badge/Agent%20Skill-SKILL.md-blueviolet)](SKILL.md)

**简体中文** | [English](README_EN.md)

</div>

---

将本地 HTML 幻灯片可靠导出为分页正确的 **16:9 PDF**，并自动生成逐页预览拼图（contact sheets）用于视觉核验。

### 解决什么痛点？

这个 Skill 专门解决 Chromium / Playwright 打印 HTML-PPT 时最常见的三个顽疾：

1. **只导出一页**：`.deck { height: 100vh; overflow: hidden }` 导致多页幻灯片被裁成第一页。
2. **右侧与底部被裁切**：`1920×1080` 画布直接打印到 `13.333333×7.5` 英寸页面时，CSS 像素映射不一致导致边缘裁切。
3. **页数误判**：编辑器或 overview 模式运行时复制 `.slide` 节点，导致实际导出页数异常。

---

## 适用范围

- 输入为本地 `.html` 文件，主体结构为 `.deck > .slide`。
- 幻灯片为 16:9 比例，默认设计画布 `1920×1080`（可通过 `--width` / `--height` 指定如 `1280×720`）。
- 不用于 PPTX 文件，也不用于普通长网页转 PDF。

---

## 安装

### 通过 Skills CLI 安装（推荐）

```bash
npx skills add https://github.com/Euclid-Jie/html-ppt-to-pdf
```

### 手动克隆到对应 Agent 技能目录

```powershell
# WorkBuddy
git clone https://github.com/Euclid-Jie/html-ppt-to-pdf "$env:USERPROFILE\.workbuddy\skills\html-ppt-to-pdf"

# Codex
git clone https://github.com/Euclid-Jie/html-ppt-to-pdf "$env:USERPROFILE\.codex\skills\html-ppt-to-pdf"
```

---

## 环境依赖

- **Node.js 20+** 与 **Playwright**（若 Agent 已自带 bundled Playwright，脚本会自动发现）
- **Chrome / Edge** 或 Playwright Chromium
- **Python 3.9+**，以及 `pypdf`、`Pillow` 和 Poppler 的 `pdftoppm`

独立安装依赖：

```bash
npm install
python -m pip install -r requirements.txt
npx playwright install chromium   # 系统已有 Chrome / Edge 时通常可省略
```

---

## 使用方式

### 在 AI Agent 中调用

```text
使用 $html-ppt-to-pdf 把这个 HTML 幻灯片导出为 PDF，并逐页检查是否裁切。
```

### 直接运行命令行脚本

```powershell
# 导出 PDF（默认 1920x1080）
node scripts\export_html_ppt_to_pdf.mjs input.html output.pdf

# 校验页数、尺寸、每页文本并生成逐页视觉拼图
python scripts\verify_pdf.py output.pdf --expected-pages 10 --render-dir tmp\pdf-qa
```

如果源文件按 `1280×720` 设计：

```powershell
node scripts\export_html_ppt_to_pdf.mjs input.html output.pdf --width 1280 --height 720
```

核验脚本会输出 PDF 页数、页面尺寸、每页文本字符数，并生成 `contact-*.png`。最终仍建议逐张查看这些拼图——结构校验不能替代视觉检查。

---

## 开发与测试

```powershell
node --check scripts\export_html_ppt_to_pdf.mjs
python -m py_compile scripts\verify_pdf.py
node scripts\export_html_ppt_to_pdf.mjs tests\fixtures\two-slide.html tmp\test.pdf
python scripts\verify_pdf.py tmp\test.pdf --expected-pages 2 --render-dir tmp\qa
```

GitHub Actions（[`.github/workflows/test.yml`](.github/workflows/test.yml)）会在 Ubuntu 上自动运行端到端导出并校验两页测试幻灯片的页数与 16:9 页面尺寸。

---

## License

[MIT](LICENSE) © 2026 WeiJie Ou
