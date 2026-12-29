# zhijian pdf/epub reader

纸间阅读器让你在 Windows 上像翻纸质书一样阅读。点击左右书页就能前后翻页，也可以用键盘或 Xbox 兼容手柄控制。

**Windows 10 / 11 x64** · **简体中文 / English** · **v1.2.0** · [MIT](LICENSE)

[English guide](#english-guide) · [中文使用说明](使用说明.txt) · [源码结构](源码说明.txt) · [第三方许可](THIRD_PARTY.md)

![中文双页阅读，演示书为《渡口来信》](docs/reading-zh.png)

## 开始阅读

1. 在仓库的 **Releases** 中下载发布的 Windows 程序，或按下方步骤从源码编译。运行时需要 .NET Framework 4.8 和 [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/)。编译所用的 SDK 组件已随源码提供。
2. 打开程序后将书拖入窗口，或按 **Ctrl+O**。当程序位于名为 `纸间阅读器` 的文件夹中，书架列出上一级目录的书籍。其他情况下列出程序所在目录中的书籍。
3. 首次启动使用简体中文。点击手柄图标左侧的地球图标选择 **English**，程序会记住语言。切换界面语言保留当前书页和原文。
4. 点击 **Aa** 调整配色、字号、字体、行距和翻页动画。全屏时鼠标静止两秒即隐藏。进度和偏好保存在本机的 `%LOCALAPPDATA%\ZhijianReader`。

| 操作 | 鼠标或键盘 | Xbox 兼容手柄 |
| --- | --- | --- |
| 上一组 | 点击左页、←、Page Up | X、B、LT、LB、左摇杆向左 |
| 下一组 | 点击右页、→、空格、Page Down | A、Y、RT、RB、左摇杆向右 |
| 目录与跳页 | T 打开目录，点击右下角页码跳转 | — |
| 全屏 | F11 切换，Esc 退出 | — |

**Quest 和 Virtual Desktop** 支持桌面射线点击。要直接按键翻页，请在 VD 中选择 Xbox 手柄模拟并让阅读器窗口获得焦点。每次按下翻一组，长按不会连翻。测试使用模拟输入，实际串流效果取决于设备与 VD 设置。

## 格式与限制

- **PDF** 支持原版、放大拖动、书签和文字重排。重排需要文字层。扫描件不提供 OCR，图表和复杂分栏请用原版查看。
- **EPUB 2 / 3** 支持目录、正文和常见位图。固定版式和复杂样式会简化。无目录时尝试识别正文标题。
- **TXT、Markdown、HTML、DOCX、FB2** 以正文为主。标题检测可能误判或遗漏。仅支持无 DRM 的电子书。

## 从源码构建和测试

在 Windows 上解压完整源码，进入包含本 README 的文件夹，在 PowerShell 中运行以下命令。无需下载 npm 包。

```powershell
& .\src\build.ps1
& .\verify.ps1
```

第一条命令生成 `src\纸间阅读器.exe`。第二条命令使用独立的测试配置和合成书籍，生成 `report.json`。测试需要能运行 WebView2 的 Windows 桌面会话。

## English guide

**zhijian pdf/epub reader** is a two-page reader for Windows x64. It opens local PDF, EPUB, TXT, Markdown, HTML, DOCX and FB2 files. Scanned PDFs need an existing text layer for reflow. OCR and DRM-protected books are unsupported.

![English library with demonstration titles](docs/library-en.png)

- **Switch languages** with the globe to the left of the gamepad. Choose **English**. The default is Simplified Chinese. The app remembers your choice and keeps the book in its original language.
- **Open a book** with Ctrl+O or drop it into the window. Click the left or right page to turn a spread. Press T for contents, F11 for full screen and Esc to exit.
- **Use a controller** with the reader in focus. A or Y turns forward. B or X goes back. Quest users can point and click through Virtual Desktop or use Xbox controller emulation. Controller tests use simulated input.
- **Build on Windows** with .NET Framework 4.8 and WebView2 Runtime. Run the two PowerShell commands above from the repository root. The first builds the executable and the second runs integration checks.

## License

The original reader code is available under the [MIT License](LICENSE). Bundled components retain their own [licenses and notices](THIRD_PARTY.md).
