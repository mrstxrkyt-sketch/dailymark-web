using System;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Threading;
using System.Threading.Tasks;
using System.Text;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
[assembly: AssemblyTitle("DailyMark")]
[assembly: AssemblyProduct("DailyMark")]
[assembly: AssemblyVersion("5.0.0.0")]
static class App {
    internal static string Bin;
    internal static string Root;
    internal static string Html;
    internal static bool Test=false;
    internal static string Base = AppDomain.CurrentDomain.BaseDirectory;
    [DllImport("user32")] static extern bool SetProcessDpiAwarenessContext(IntPtr dpi);
    [STAThread] static void Main(string[] args){
        try{SetProcessDpiAwarenessContext(new IntPtr(-4));}catch{}
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
#if TEST
        Test=true;
#endif
        Root=Test?Path.Combine(Base,"Trial3"):Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Daymark");
        bool first;
        using(var instance=new Mutex(true,Test?"Local\\Daymark.Test.4":"Local\\Daymark.2026.v1",out first)){
            if(!first){BringBack();return;}
            try{
                Directory.CreateDirectory(Root);
                using(var reader=new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("Daymark.html"),Encoding.UTF8))Html=reader.ReadToEnd();
                Bin=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),@"Microsoft Office\root\Office16\ADDINS\Microsoft Power Query for Excel Integrated\bin");
                if(!File.Exists(Path.Combine(Bin,"Microsoft.Web.WebView2.WinForms.dll")))throw new FileNotFoundException("Microsoft WebView2 .NET components were not found.");
                AppDomain.CurrentDomain.AssemblyResolve+=Resolve;
                Run();
            }catch(Exception e){Error(e);}
        }
    }
    [System.Runtime.CompilerServices.MethodImpl(System.Runtime.CompilerServices.MethodImplOptions.NoInlining)]
    static void Run(){Application.Run(new Planner());}
    static Assembly Resolve(object sender,ResolveEventArgs args){
        string name=new AssemblyName(args.Name).Name;
        if(name=="Microsoft.Web.WebView2.Core"||name=="Microsoft.Web.WebView2.WinForms")
            return Assembly.LoadFrom(Path.Combine(Bin,name+".dll"));
        return null;
    }
    [DllImport("user32",CharSet=CharSet.Unicode)] static extern IntPtr FindWindow(string cls,string title);
    [DllImport("user32")] static extern bool SetForegroundWindow(IntPtr hwnd);
    [DllImport("user32")] static extern bool IsIconic(IntPtr hwnd);
    [DllImport("user32")] static extern bool ShowWindow(IntPtr hwnd,int state);
    static void BringBack(){var h=FindWindow(null,"DailyMark");if(h==IntPtr.Zero)h=FindWindow(null,"Daymark");if(h!=IntPtr.Zero){ShowWindow(h,9);SetForegroundWindow(h);}}
    internal static void Log(string text){if(Test)File.AppendAllText(Path.Combine(Base,"check.log"),text+Environment.NewLine);}
    internal static void Error(Exception e){if(Test)Log(e.ToString());else MessageBox.Show("Could not open DailyMark. Your data has not been changed.\n\n"+e.GetBaseException().Message+"\n\nYour original calendar remains in the Daymark folder in Local AppData.","Daymark",MessageBoxButtons.OK,MessageBoxIcon.Warning);}
}
class Planner: Form {
    [DllImport("user32.dll")] static extern bool ReleaseCapture();
    [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr h,int msg,IntPtr wp,IntPtr lp);
    [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr h,int attr,ref int val,int size);
    [DllImport("gdi32.dll")] static extern IntPtr CreateRoundRectRgn(int l,int t,int r,int b,int x,int y);
    [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr handle);
    WebView2 browser;
    string plan=Path.Combine(App.Root,"DailyMark-v3.dat");
    string original=Path.Combine(App.Root,"Calendar.json");
    string ReadCalendar(){
        if(File.Exists(plan)){
            byte[] bytes=System.Security.Cryptography.ProtectedData.Unprotect(File.ReadAllBytes(plan),null,System.Security.Cryptography.DataProtectionScope.CurrentUser);
            return Encoding.UTF8.GetString(bytes);
        }
        if(File.Exists(plan+".previous"))throw new IOException("Your calendar is missing. A previous copy is available in "+App.Root);
        string v2=Path.Combine(App.Root,"Daymark-v2.dat");
        if(File.Exists(v2)){
            return Encoding.UTF8.GetString(System.Security.Cryptography.ProtectedData.Unprotect(File.ReadAllBytes(v2),null,System.Security.Cryptography.DataProtectionScope.CurrentUser));
        }
        if(File.Exists(v2+".previous"))throw new IOException("Version 2 data is missing. Keep the previous copy in "+App.Root);
        if(!File.Exists(original))return "";
        string old=File.ReadAllText(original);
        if(String.IsNullOrWhiteSpace(old))throw new IOException("The original calendar file is empty.");
        return old;
    }
    bool closing,loaded,waiting,failed,started;
    Rectangle normal;
    bool maximized;
    public Planner(){
        Text="DailyMark";Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor=Color.FromArgb(24,25,27);FormBorderStyle=FormBorderStyle.None;
        StartPosition=FormStartPosition.Manual;
        var area=Screen.PrimaryScreen.WorkingArea;
        float scale;using(var g=Graphics.FromHwnd(IntPtr.Zero))scale=g.DpiX/96f;
        int w=Math.Min((int)(1100*scale),area.Width-40),h=Math.Min((int)(752*scale),area.Height-42);
        MinimumSize=new Size(Math.Min((int)(820*scale),w),Math.Min((int)(550*scale),h));
        Bounds=new Rectangle(area.Left+(area.Width-w)/2,area.Top+(area.Height-h)/2,w,h);
        if(App.Test){Location=new Point(-6000,-6000);ShowInTaskbar=false;}
        Padding=new Padding(4);
        browser=new WebView2{Dock=DockStyle.Fill,DefaultBackgroundColor=BackColor};
        Controls.Add(browser);
        Shown+=Initialize;
        Resize+=delegate{Round();};FormClosing+=HandleClose;
    }
    void Round(){
        if(!IsHandleCreated||WindowState==FormWindowState.Minimized)return;
        var old=Region;
        if(maximized){Region=null;}else{
            int d=42;IntPtr r=CreateRoundRectRgn(0,0,Width+1,Height+1,d,d);
            Region=Region.FromHrgn(r);DeleteObject(r);
        }
        if(old!=null)old.Dispose();
    }
    protected override void WndProc(ref Message m){
        base.WndProc(ref m);
        if(m.Msg==0x84&&!maximized){
            var p=PointToClient(Cursor.Position);
            bool l=p.X<5,r=p.X>=Width-5,t=p.Y<5,b=p.Y>=Height-5;
            if(l||r||t||b)m.Result=new IntPtr(t?(p.X<16?13:p.X>Width-16?14:12):b?(p.X<16?16:p.X>Width-16?17:15):l?10:11);
        }
    }
    void Maximize(){
        if(!maximized){normal=Bounds;maximized=true;Padding=Padding.Empty;Bounds=Screen.FromControl(this).WorkingArea;}
        else{maximized=false;Padding=new Padding(4);Bounds=normal;}Round();
    }
    async void Initialize(object sender,EventArgs args){
        try{
            Round();int dark=1;DwmSetWindowAttribute(Handle,20,ref dark,4);
            CoreWebView2Environment.SetLoaderDllFolderPath(App.Bin);
            var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(App.Root,"View"));
            await browser.EnsureCoreWebView2Async(env);
            var core=browser.CoreWebView2;
            core.Settings.AreDevToolsEnabled=false;core.Settings.AreDefaultContextMenusEnabled=false;
            core.Settings.IsStatusBarEnabled=false;core.Settings.IsZoomControlEnabled=false;
            core.Settings.AreBrowserAcceleratorKeysEnabled=false;
            core.Settings.IsBuiltInErrorPageEnabled=false;
            core.NewWindowRequested+=(s,e)=>{e.Handled=true;};
            core.NavigationStarting+=(s,e)=>{App.Log("nav "+e.Uri.Substring(0,Math.Min(55,e.Uri.Length)));if(started||!(e.Uri=="about:blank"||e.Uri.StartsWith("data:text/html")))e.Cancel=true;else started=true;};
            core.PermissionRequested+=(s,e)=>{e.State=CoreWebView2PermissionState.Deny;};
            core.WebMessageReceived+=Receive;
            core.ProcessFailed+=(s,e)=>{App.Log("Process failed "+e.ProcessFailedKind);if(e.ProcessFailedKind==CoreWebView2ProcessFailedKind.RenderProcessExited||e.ProcessFailedKind==CoreWebView2ProcessFailedKind.BrowserProcessExited){loaded=false;Close();}};
            App.Log("initialized");core.NavigationCompleted+=(s,e)=>App.Log("navigation "+e.IsSuccess+" "+e.WebErrorStatus);core.NavigateToString(App.Html);
#if TEST
            await Task.Delay(2000);if(!loaded&&!IsDisposed)App.Log("not loaded: "+await core.ExecuteScriptAsync("[location.href.slice(0,50),document.body?.innerText.slice(0,350),typeof boot,document.scripts.length]"));
#endif
        }catch(Exception e){App.Error(e);closing=true;Close();}
    }
    void Send(string text){browser.CoreWebView2.PostWebMessageAsString(text);}
    void Write(string path,string text){
        string tmp=path+"."+Guid.NewGuid().ToString("N")+".tmp";
        try{
            using(var f=new FileStream(tmp,FileMode.CreateNew,FileAccess.Write,FileShare.None)){
                byte[] bytes=new UTF8Encoding(false).GetBytes(text);
                if(path==plan)bytes=System.Security.Cryptography.ProtectedData.Protect(bytes,null,System.Security.Cryptography.DataProtectionScope.CurrentUser);
                f.Write(bytes,0,bytes.Length);f.Flush(true);
            }
            if(File.Exists(path))File.Replace(tmp,path,path==plan?plan+".previous":null);
            else File.Move(tmp,path);
        }finally{if(File.Exists(tmp))File.Delete(tmp);}
    }
    bool background,quitting;
    NotifyIcon trayIcon;
    System.Windows.Forms.Timer heartbeat,hideAlert;
    void AutoStart(bool on){
        try{
            using(var k=Microsoft.Win32.Registry.CurrentUser.CreateSubKey(@"Software\Microsoft\Windows\CurrentVersion\Run")){
                if(on)k.SetValue("DailyMark","\""+Application.ExecutablePath+"\"");
                else k.DeleteValue("DailyMark",false);
            }
        }catch{Send("toast|Could not update Windows startup");}
    }
    void ShowApp(){
        Show(); WindowState=FormWindowState.Normal;Activate();browser.Focus();Send("daily|");
    }
    void SetupAlerts(){
        trayIcon=new NotifyIcon{Icon=this.Icon,Text="DailyMark",Visible=background};
        var menu=new ContextMenuStrip();
        menu.Items.Add("Open DailyMark",null,(s,e)=>ShowApp());
        menu.Items.Add("Quit",null,(s,e)=>{quitting=true;Close();});
        trayIcon.ContextMenuStrip=menu;
        trayIcon.MouseClick+=(s,e)=>{if(e.Button==MouseButtons.Left)ShowApp();};
        trayIcon.BalloonTipClicked+=(s,e)=>{ShowApp();Send("open|");};
        heartbeat=new System.Windows.Forms.Timer{Interval=12000};
        heartbeat.Tick+=(s,e)=>{if(loaded&&!closing)Send("daily|");};heartbeat.Start();
        hideAlert=new System.Windows.Forms.Timer{Interval=22000};
        hideAlert.Tick+=(s,e)=>{hideAlert.Stop();if(!background)trayIcon.Visible=false;};
        FormClosed+=(s,e)=>{heartbeat.Dispose();hideAlert.Dispose();trayIcon.Visible=false;trayIcon.Dispose();menu.Dispose();};
    }
    void Alert(string data){
        int i=data.IndexOf('|');if(i<0||trayIcon==null)return;
        trayIcon.Visible=true;
        trayIcon.ShowBalloonTip(10000,data.Substring(0,i),data.Substring(i+1),ToolTipIcon.Info);
        hideAlert.Stop();hideAlert.Start();
    }

    void Receive(object sender,CoreWebView2WebMessageReceivedEventArgs e){
        App.Log("msg "+e.Source.Substring(0,Math.Min(55,e.Source.Length)));if(e.Source!="about:blank")return;
        string msg=e.TryGetWebMessageAsString();int sep=msg.IndexOf('|');if(sep<0)return;
        string cmd=msg.Substring(0,sep),data=msg.Substring(sep+1);App.Log(cmd);
        try{
            switch(cmd){
                case "tray":background=data=="1";if(!App.Test&&trayIcon!=null)trayIcon.Visible=background;break;
                case "auto":if(!App.Test)AutoStart(data=="1");break;
                case "notify":if(!App.Test)Alert(data);break;
                case "ready":Send("data|"+ReadCalendar());break;
                case "loaded":loaded=true;browser.Focus();if(!App.Test)SetupAlerts();
#if TEST
                    Check();
#endif
                    break;
                case "invalid":throw new Exception("The calendar is unreadable. A previous copy may be available in "+App.Root);
                case "save":if(!loaded)return;if(File.Exists(plan)&&!File.Exists(plan+".pre5"))File.Copy(plan,plan+".pre5",false);Write(plan,data);failed=false;Send("saved|");break;
                case "flushed":if(waiting){waiting=false;if(!failed){closing=true;BeginInvoke(new Action(Close));}}break;
                case "min":WindowState=FormWindowState.Minimized;break;
                case "max":Maximize();break;
                case "drag":if(!maximized){ReleaseCapture();SendMessage(Handle,0xA1,new IntPtr(2),IntPtr.Zero);}break;
                case "close":Close();break;
                case "backup":
                    using(var dlg=new SaveFileDialog{Title="Export DailyMark backup",Filter="DailyMark backup (*.json)|*.json",FileName="DailyMark-"+DateTime.Today.ToString("yyyy-MM-dd")+".json",DefaultExt="json"}){
                        if(dlg.ShowDialog(this)==DialogResult.OK){if(Path.GetDirectoryName(dlg.FileName).Equals(App.Root,StringComparison.OrdinalIgnoreCase)){Send("toast|Choose a different folder for your backup");return;}Write(dlg.FileName,data);Send("toast|Backup saved");}
                    }break;
                case "import":
                    using(var dlg=new OpenFileDialog{Title="Restore DailyMark backup",Filter="DailyMark backup (*.json)|*.json"}){
                        if(dlg.ShowDialog(this)==DialogResult.OK){if(new FileInfo(dlg.FileName).Length>64000000)throw new Exception("Backup exceeds 64 MB.");Send("import|"+File.ReadAllText(dlg.FileName));}
                    }break;
            }
        }catch(Exception ex){App.Log(ex.ToString());if(cmd=="save"){failed=true;Send("error|");}
            else if(cmd=="ready"||cmd=="invalid"){App.Error(ex);closing=true;Close();}else Send("toast|"+ex.Message);}
    }
    async void HandleClose(object sender,FormClosingEventArgs e){
        if(!loaded||closing)return;
        if(background&&!quitting&&!failed&&e.CloseReason==CloseReason.UserClosing){e.Cancel=true;Send("flush|");Hide();return;}
        e.Cancel=true;if(waiting)return;
        if(failed&&MessageBox.Show("Your latest changes could not be saved. Close without saving them?","Daymark",MessageBoxButtons.YesNo)==DialogResult.Yes){closing=true;BeginInvoke(new Action(Close));return;}
        waiting=true;Send("flush|");await Task.Delay(3000);
        if(waiting&&!IsDisposed){waiting=false;if(MessageBox.Show("DailyMark did not respond. Close and risk losing recent edits?","Daymark",MessageBoxButtons.YesNo)==DialogResult.Yes){closing=true;Close();}}
    }
#if TEST
    async void Check(){
        try{
            var core=browser.CoreWebView2;
            foreach(string s in File.ReadAllLines(Path.Combine(App.Base,"checks.txt"))){
                await Task.Delay(105);
                if(s.StartsWith("shot:")){
                    await Task.Delay(540);
                    using(var f=File.Create(Path.Combine(App.Base,s.Substring(5)+".png")))await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
                }else if(s=="small"){Size=MinimumSize;}
                else if(s=="refresh"){Send("data|"+ReadCalendar());return;}
                else if(s.Length>0){App.Log(await core.ExecuteScriptAsync("(()=>{try{"+s+"}catch(e){return String(e)+' '+e.stack}})()"));}
            }
            App.Log("finished");Close();
        }catch(Exception ex){App.Log(ex.ToString());closing=true;Close();}
    }
#endif
}

