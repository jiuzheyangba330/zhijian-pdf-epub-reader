using System;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Drawing;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyVersion("1.2.0.0")]
[assembly: AssemblyFileVersion("1.2.0.0")]
[assembly: AssemblyProduct("纸间阅读器")]

static class Boot {
    public static string root,dir;
    [DllImport("kernel32.dll",CharSet=CharSet.Unicode)] static extern bool SetDllDirectory(string p);
    [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr mode);
    [STAThread] public static void Main(string[] args) {
        try {
            SetProcessDpiAwarenessContext(new IntPtr(-4));
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"ZhijianReader");
#if TEST
            root=Path.Combine(Application.StartupPath,"test-profile");
#endif
            var asm=Assembly.GetExecutingAssembly();
            dir=Path.Combine(root,"app-"+asm.ManifestModule.ModuleVersionId.ToString("N").Substring(0,12));
            if(!Directory.Exists(dir)){
                var temp=dir+"-"+Guid.NewGuid().ToString("N");
                Directory.CreateDirectory(temp);
                using(var z=new ZipArchive(asm.GetManifestResourceStream("bundle"),ZipArchiveMode.Read))
                    z.ExtractToDirectory(temp);
                try {Directory.Move(temp,dir);} catch(IOException){ if(!Directory.Exists(dir))throw; }
            }
            SetDllDirectory(dir);
            AppDomain.CurrentDomain.AssemblyResolve+=(s,e)=>{
                var n=new AssemblyName(e.Name).Name;
                return n.StartsWith("Microsoft.Web.WebView2.") && !n.EndsWith(".resources") ? Assembly.LoadFrom(Path.Combine(dir,n+".dll")):null;
            };
            Run(args);
        } catch(Exception e){Error(e);}
    }
    public static void Error(Exception e){
#if TEST
        File.WriteAllText(Path.Combine(Application.StartupPath,"error.log"),e.ToString());
#else
        MessageBox.Show("启动失败，请确认已安装 Microsoft Edge WebView2 运行时。\nUnable to start. Check that Microsoft Edge WebView2 Runtime is installed.\n"+e.Message,"纸间阅读器");
#endif
    }
    [System.Runtime.CompilerServices.MethodImpl(System.Runtime.CompilerServices.MethodImplOptions.NoInlining)]
    static void Run(string[] args){Application.Run(new Reader(args));}
}
class Reader : Form {
    readonly WebView2 view=new WebView2();
    CoreWebView2 core;
    readonly JavaScriptSerializer json=new JavaScriptSerializer();
    readonly Timer timer=new Timer{Interval=25};
    readonly string[] args;
    string[] shelf=new string[0];
    string bookUrl,bookPath;
    readonly string[] formats={".pdf",".epub",".edub",".txt",".md",".markdown",".html",".htm",".docx",".fb2"};
    bool full,connected,wasNext,wasPrev;
    FormWindowState oldState;
    Rectangle saved;
    [StructLayout(LayoutKind.Sequential)] struct State { public uint packet; public ushort buttons; public byte lt,rt; public short lx,ly,rx,ry; }
    [DllImport("xinput1_4.dll")] static extern uint XInputGetState(int i,out State s);
    public Reader(string[] a){
        args=a; Text="纸间阅读器"; Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        MinimumSize=new Size(780,510); StartPosition=FormStartPosition.CenterScreen;
        BackColor=Color.FromArgb(233,234,226);
        Size=new Size(1440,940); WindowState=FormWindowState.Maximized;
#if TEST
        WindowState=FormWindowState.Normal; ClientSize=new Size(1440,920); ShowInTaskbar=false; Opacity=0;
#endif
        view.Dock=DockStyle.Fill; Controls.Add(view);
        Shown+=async (s,e)=>{
            try{
                var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(Boot.root,"Profile"));
                await view.EnsureCoreWebView2Async(env);
                core=view.CoreWebView2;
                core.Settings.AreDefaultContextMenusEnabled=false; core.Settings.IsStatusBarEnabled=false;
                core.Settings.IsZoomControlEnabled=false; core.Settings.AreBrowserAcceleratorKeysEnabled=false;
                core.Settings.AreDevToolsEnabled=false;
                core.SetVirtualHostNameToFolderMapping("paper.local",Path.Combine(Boot.dir,"web"),CoreWebView2HostResourceAccessKind.DenyCors);
                core.NavigationStarting+=(o,n)=>{if(n.Uri!="https://paper.local/index.html")n.Cancel=true;};
                core.NewWindowRequested+=(o,n)=>n.Handled=true;
                core.AddWebResourceRequestedFilter("https://open.paper.local/book/*",CoreWebView2WebResourceContext.All);
                core.WebResourceRequested+=(o,r)=>{
                    if(r.Request.Uri==bookUrl)try{
                        var f=new FileStream(bookPath,FileMode.Open,FileAccess.Read,FileShare.ReadWrite|FileShare.Delete);
                        r.Response=env.CreateWebResourceResponse(f,200,"OK","Access-Control-Allow-Origin: https://paper.local\r\nContent-Type: application/octet-stream\r\nCache-Control: no-store\r\nContent-Length: "+f.Length);
                        return;
                    }catch(IOException){}catch(UnauthorizedAccessException){}
                    r.Response=env.CreateWebResourceResponse(null,404,"Missing","");
                };
                core.WebMessageReceived+=(o,m)=>{
                    if(m.Source!="https://paper.local/index.html")return;
                    var msg=m.TryGetWebMessageAsString();
#if TEST
                    if(msg.StartsWith("test-pad:")){
                        var vals=msg.Substring(9).Split(',');
                        ReadInput(new State{buttons=ushort.Parse(vals[0]),lt=byte.Parse(vals[1]),rt=byte.Parse(vals[2]),lx=short.Parse(vals[3])});return;
                    }
#endif
                    if(msg=="language:en" || msg=="language:zh-CN"){ Text=msg=="language:en"?"Zhijian Reader":"纸间阅读器"; return; }
                    if(msg=="ready"){
                        RefreshShelf();
                        if(args.Length>0 && File.Exists(args[0])) Open(args[0]);
#if !TEST
                        timer.Tick+=(t,v)=>Poll();timer.Start();
#endif
#if TEST
                        Verify();
#endif
                    } else if(msg=="shelf") RefreshShelf();
                    else if(msg.StartsWith("open:")){
                        int i;if(int.TryParse(msg.Substring(5),out i)&&i>=0&&i<shelf.Length)Open(shelf[i]);
                    }else if(msg=="full" || (msg=="esc" && full)){
                        if(!full){
                            oldState=WindowState; saved=oldState==FormWindowState.Normal?Bounds:RestoreBounds;
                            var bounds=Screen.FromControl(this).Bounds;
                            WindowState=FormWindowState.Normal; FormBorderStyle=FormBorderStyle.None; Bounds=bounds;
                        }else{
                            FormBorderStyle=FormBorderStyle.Sizable;Bounds=saved;WindowState=oldState;
                        }
                        full=!full; Send(new{full});
                    }
                };
                core.Navigate("https://paper.local/index.html"); view.Focus();
            }catch(Exception err){Boot.Error(err);Close();}
        };
        FormClosed+=(s,e)=>timer.Dispose();
    }
    void Send(object data){core.PostWebMessageAsJson(json.Serialize(data));}
    void RefreshShelf(){
        string p=Application.StartupPath;
        if(Path.GetFileName(p)=="纸间阅读器")p=Path.GetDirectoryName(p);
#if TEST
        p=Path.Combine(Application.StartupPath,"tests");
#endif
        try {
            shelf=Directory.GetFiles(p).Where(f=>formats.Contains(Path.GetExtension(f).ToLowerInvariant()) && !Path.GetFileName(f).StartsWith("~$")).OrderByDescending(File.GetLastWriteTimeUtc).Take(2000).ToArray();
        } catch {shelf=new string[0];}
        Send(new{shelf=shelf.Select(f=>Path.GetFileName(f)).ToArray(),folder=Path.GetFileName(p)});
    }
    void Open(string path){
        bookPath=path;bookUrl="https://open.paper.local/book/"+Guid.NewGuid().ToString("N");
        Send(new{url=bookUrl,name=Path.GetFileName(path)});
    }
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    int tick=0;
    void Poll(){
        if(GetForegroundWindow()!=Handle || (!connected && ++tick%20!=1)) return;
        ReadInput(null);
    }
    void ReadInput(State? simulated){
        bool now=false,next=false,prev=false;
        for(int i=0;i<4;i++){
            State pad;
            if(simulated.HasValue){if(i!=0)break;pad=simulated.Value;}
            else if(XInputGetState(i,out pad)!=0)continue;
            now=true;
            next|=(pad.buttons&0x9208)!=0 || pad.rt>(wasNext?90:160) || pad.lx>(wasNext?11000:22000);
            prev|=(pad.buttons&0x6104)!=0 || pad.lt>(wasPrev?90:160) || pad.lx<(wasPrev?-11000:-22000);
        }
        if(now!=connected){connected=now;Send(new{connected});}
        if(next&&!wasNext&&!prev)Send(new{turn=1});
        if(prev&&!wasPrev&&!next)Send(new{turn=-1});
        wasNext=next;wasPrev=prev;
    }
#if TEST
    async void Verify(){
        try{
            for(int i=0;i<150;i++){
                await System.Threading.Tasks.Task.Delay(400);
                var result=await core.ExecuteScriptAsync("window.report||''");
                if(result!="\"\"" && result!="null"){
                    File.WriteAllText(Path.Combine(Application.StartupPath,"report.json"),result);
                    break;
                }
            }
        }catch(Exception err){Boot.Error(err);}
        Close();
    }
#endif
}

