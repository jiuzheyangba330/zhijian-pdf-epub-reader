// Each row contains the default Simplified Chinese label and its English translation.
// Keep book titles, filenames, chapter text and document content out of this table.
const messages = {
  app: ['纸间阅读器', 'Zhijian Reader'],
  brand: ['纸间', 'Zhijian'],
  home: ['返回书架', 'Back to library'],
  open: ['打开', 'Open'],
  openHint: ['打开本地文件  Ctrl+O', 'Open a local file  Ctrl+O'],
  toc: ['目录', 'Contents'],
  contents: ['章节目录', 'Contents'],
  tocHint: ['章节目录  T', 'Contents  T'],
  mode: ['PDF 版式切换', 'Switch PDF layout'],
  reflow: ['文字重排', 'Reflow'],
  original: ['原版阅读', 'Original'],
  language: ['界面语言', 'Language'],
  langHint: ['界面语言 / Language', 'Language / 界面语言'],
  pad: ['手柄与快捷键', 'Gamepad & shortcuts'],
  settings: ['阅读设置', 'Reading settings'],
  full: ['全屏  F11', 'Full screen  F11'],
  exit: ['退出全屏  Esc', 'Exit full screen  Esc'],
  previous: ['上一组', 'Previous spread'],
  next: ['下一组', 'Next spread'],
  library: ['本地书架', 'My library'],
  refresh: ['刷新书架', 'Refresh library'],
  refreshed: ['书架已刷新', 'Library refreshed'],
  bookCount: ['{0} 本', '{0} books'],
  oneBook: ['1 本', '1 book'],
  progress: ['上次读到 {0}%', '{0}% read'],
  document: ['{0} 文档', '{0} document'],
  empty: ['把书放进书架目录，或点击下方按钮选择文件。', 'Add books to the library folder or open a file below.'],
  choose: ['打开其他书籍', 'Open another book'],
  chooseFirst: ['打开本地书籍', 'Open a book'],
  drop: ['也可拖入 PDF、EPUB、TXT、DOCX 等文件', 'Or drop a PDF, EPUB, TXT or DOCX file here'],
  turnTip: ['点击左页往前翻，点击右页往后翻', 'Click the left page to go back or the right page to go forward'],
  fullTip: ['按 F11 全屏阅读', 'Press F11 for full screen'],
  readingProgress: ['阅读进度', 'Reading progress'],
  jumpHint: ['跳转到页码', 'Go to page'],
  jumpTitle: ['跳转到页码 · 共 {0} 页', 'Go to page (1–{0})'],
  jump: ['跳转', 'Go'],
  close: ['关闭', 'Close'],
  search: ['查找章节', 'Find a chapter'],
  count: ['{0} 项', '{0} entries'],
  oneEntry: ['1 项', '1 entry'],
  fontSize: ['字号', 'Font size'],
  pdfZoom: ['原版缩放 · 放大后拖动查看', 'Zoom · Drag to pan when enlarged'],
  font: ['字体', 'Typeface'],
  serif: ['宋体', 'Serif'],
  sans: ['黑体', 'Sans serif'],
  kai: ['楷体', 'Kai'],
  spacing: ['行距', 'Line spacing'],
  tight: ['紧凑', 'Compact'],
  normal: ['标准', 'Normal'],
  wide: ['宽松', 'Relaxed'],
  paper: ['纸张颜色', 'Paper color'],
  warm: ['暖白', 'Warm'],
  white: ['纯白', 'White'],
  green: ['护眼', 'Sage'],
  tan: ['羊皮', 'Sepia'],
  dark: ['夜间', 'Night'],
  animate: ['翻页动画', 'Page turn animation'],
  reset: ['恢复默认设置', 'Reset reading settings'],
  connected: ['●　已连接 Xbox 兼容手柄', '●  Xbox-compatible gamepad connected'],
  noPad: ['未检测到 Xbox 手柄，可使用射线点击', 'No Xbox gamepad detected. Point and click to turn pages.'],
  point: ['桌面模式下，用射线指向左页或右页，按扳机点击。', 'In desktop mode, point at either page and press the trigger.'],
  setup: ['想直接按键翻页，在 VD 的 Input 中启用', 'For button controls, open Input in Virtual Desktop. Enable'],
  and: ['和', 'and'],
  xbox: ['，选择 Xbox 布局，点击阅读器使其获得焦点。', ', select the Xbox layout, then click the reader to focus it.'],
  leftPad: ['X 或 B　/　LT　/　LB', 'X or B / LT / LB'],
  rightPad: ['A 或 Y　/　RT　/　RB', 'A or Y / RT / RB'],
  stick: ['也可以左右拨动左摇杆。按住不会连续翻页。', 'You can also move the left stick sideways. Hold a button and the page turns only once.'],
  keyboard: ['键盘', 'Keyboard'],
  keyBack: ['←　或　Page Up', '← or Page Up'],
  keyNext: ['→　或　空格', '→ or Space'],
  zoomKeys: ['缩小 / 放大', 'Zoom out / in'],
  otherKeys: ['目录 / 全屏', 'Contents / Full screen'],
  opening: ['正在打开书籍…', 'Opening book…'],
  unsupported: ['暂不支持此文件格式。', 'This file format is not supported.'],
  unreadable: ['文件无法读取，请刷新书架或重新选择。', 'Could not read the file. Refresh the library or select it again.'],
  cancelled: ['已取消密码输入。', 'Password entry cancelled.'],
  password: ['输入 PDF 密码', 'Enter the PDF password'],
  retry: ['密码错误，请重新输入', 'Incorrect password. Try again.'],
  failed: ['打开失败 · ', 'Could not open book · '],
  check: ['请检查文件内容', 'Check the file and try again.'],
  readMarks: ['正在读取 PDF 书签…', 'Reading PDF bookmarks…'],
  bookmarks: ['PDF 原书书签', 'PDF bookmarks'],
  scanning: ['正在从正文识别章节…', 'Finding chapters…'],
  scanProgress: ['正文识别中　{0} / {1}', 'Scanning pages {0} / {1}'],
  pdfDetected: ['PDF 正文自动识别', 'Detected PDF headings'],
  noBookmarks: ['未发现书签或可识别标题，可按页码跳转', 'No bookmarks or headings found. Jump by page number.'],
  extract: ['正在提取 PDF 文字…', 'Extracting PDF text…'],
  extracting: ['正在提取文字　{0} / {1}', 'Extracting text {0} / {1}'],
  textOnly: ['文字模式仅显示可提取正文，图表请切回原版。', 'Reflow shows text only. Select Original to see figures and tables.'],
  renderError: ['此页无法显示', 'This page could not be displayed.'],
  start: ['已到开头', 'Start of book'],
  end: ['已到末页', 'End of book'],
  large: ['解压后的文件过大', 'The uncompressed file is too large.'],
  noText: ['没有找到可读正文，文件可能为空或受保护。', 'No readable text found. The file may be empty or protected.'],
  noHeadings: ['未识别到章节，可用底部进度条跳页', 'No headings found. Use the progress bar to jump to a page.'],
  textHeadings: ['正文标题识别', 'Detected headings'],
  badEpub: ['无法读取 EPUB 目录结构，请检查文件格式。', 'Could not read the EPUB structure. Check the file format.'],
  epubContents: ['EPUB 原书目录', 'EPUB contents'],
  epubHeadings: ['EPUB 正文标题识别', 'Detected EPUB headings'],
  badDocx: ['未找到 DOCX 正文。', 'No document text found in this DOCX file.'],
  wordHeadings: ['Word 标题样式与正文识别', 'Word headings'],
  docHeadings: ['文档标题识别', 'Document headings'],
  noReflow: ['未找到足够的可提取文字，请使用原版阅读。', 'Not enough text for reflow. Use the original PDF layout.'],
  pdfText: ['PDF 文字重排', 'Reflowed PDF text']
};

export function savedLanguage(){
  return localStorage.getItem('uiLanguage') === 'en' ? 'en' : 'zh-CN';
}
export let locale = savedLanguage();
export function selectLanguage(value){
  locale = value === 'en' ? 'en' : 'zh-CN';
  localStorage.setItem('uiLanguage', locale);
}
export function t(key, ...args){
  const row = messages[key];
  if (!row) throw new Error('Unknown translation key ' + key);
  return row[locale === 'en' ? 1 : 0].replace(/\{(\d+)\}/g, (_, i) => args[i]);
}
export function localizeControls(){
  document.documentElement.lang = locale;
  document.title = t('app');
  for(const node of document.querySelectorAll('[data-label]')){
    node.textContent = t(node.dataset.label);
  }
  for(const node of document.querySelectorAll('[data-hint]')){
    node.title = t(node.dataset.hint);
    node.setAttribute('aria-label',node.title);
  }
  for(const node of document.querySelectorAll('[data-aria]')){
    node.setAttribute('aria-label',t(node.dataset.aria));
  }
  document.getElementById('filter').placeholder = t('search');
}
