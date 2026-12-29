# Third-party components

The project license covers the original Zhijian Reader code. Preserve the following notices when redistributing bundled components. The Windows executable packages these files and extracts them under the application directory in the local user profile.

| Component | Bundled terms |
| --- | --- |
| Microsoft.Web.WebView2 SDK 1.0.4402.50, WinForms, Core and loader | [Microsoft license](src/payload/LICENSE.txt) and [notices](src/payload/NOTICE.txt) |
| PDF.js 5.6.205 | [Apache License 2.0](src/payload/web/PDFJS-LICENSE.txt) |
| fflate 0.8.2 | [MIT](src/payload/web/fflate-LICENSE.txt) |
| Adobe CMaps and ICC profile | [CMaps](src/payload/web/cmaps/LICENSE) and [ICC](src/payload/web/iccs/LICENSE) |
| PDF base fonts | [Foxit](src/payload/web/standard_fonts/LICENSE_FOXIT) and [Liberation](src/payload/web/standard_fonts/LICENSE_LIBERATION) |
| PDF image and color decoders | [JBIG2, OpenJPEG, QCMS and PDF.js wrappers](src/payload/web/wasm/) |

The Microsoft Edge WebView2 Runtime is a separate system prerequisite. The runtime itself is not included in the archive.
