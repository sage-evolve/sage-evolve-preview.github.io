# Sage Evolve 项目主页

通过 GitHub Pages 访问：**https://sage-evolve.github.io/**

本仓库保存 Sage Evolve 项目主页的完整静态文件，包括页面、样式、交互模块、图表数据、图片和研究报告。无需安装依赖或执行构建。

## 本次同步来源

- 原站：https://sage-evolve-research-preview.bszh.chatgpt.site/
- Sites 版本：162
- 源码提交：`1578fd53177f1b2501c63513b1ec8435e0dd4885`
- 同步日期：2026-12-01（Asia/Shanghai）
- 将该版本的 `dist/` 内容原样放在仓库根目录；`.nojekyll` 使 GitHub Pages 直接发布静态文件。

## 发布和更新

仓库名 `sage-evolve.github.io` 与组织名对应，因此网站发布在组织根网址。

GitHub Pages 从 `main` 分支的根目录发布。修改网页或替换静态文件后推送到 `main`，GitHub 会自动部署。资源保持相对路径，以兼容当前项目网址。

本次为原站内容的一次性同步；后续只更新原站不会自动更新此仓库。

## 本地预览

在仓库目录运行：

```sh
python3 -m http.server 8000
```

然后打开 http://localhost:8000/。
