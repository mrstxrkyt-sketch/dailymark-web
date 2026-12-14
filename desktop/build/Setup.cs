using System;
using System.Reflection;
using System.IO;
using System.Windows.Forms;
using System.Drawing;
using System.Diagnostics;
using System.Runtime.InteropServices;
[assembly: AssemblyTitle("DailyMark Setup")]
[assembly: AssemblyVersion("5.0.0.0")]
class Install:Form {
    static string folder=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs","DailyMark");
    CheckBox desktop;
    Label sub;
    Button install;
    static bool web;
    [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr dpi);
    [STAThread] static void Main(){
        try{SetProcessDpiAwarenessContext(new IntPtr(-4));}catch{}
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
#if TEST
        folder=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"TestSetup");
        Directory.CreateDirectory(folder);
        Copy("DailyMark.exe");Copy("DailyMark.html");return;
#else
        Application.Run(new Install());
#endif
    }
    static void Copy(string name){
        var path=Path.Combine(folder,name);var tmp=path+Guid.NewGuid().ToString("N")+".tmp";
        try{
            using(var input=Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
            using(var output=File.Open(tmp,FileMode.CreateNew,FileAccess.Write)){input.CopyTo(output);output.Flush(true);}
            if(File.Exists(path))File.Replace(tmp,path,null);else File.Move(tmp,path);
        }finally{if(File.Exists(tmp))File.Delete(tmp);}
    }
    public Install(){
        Text="DailyMark Setup";Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        AutoScaleDimensions=new SizeF(96,96);AutoScaleMode=AutoScaleMode.Dpi;ClientSize=new Size(480,310);FormBorderStyle=FormBorderStyle.FixedDialog;
        MaximizeBox=false;MinimizeBox=false;StartPosition=FormStartPosition.CenterScreen;
        Font=new Font("Segoe UI",10);BackColor=Color.FromArgb(29,30,33);ForeColor=Color.White;
        web=!File.Exists(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),@"Microsoft Office\root\Office16\ADDINS\Microsoft Power Query for Excel Integrated\bin\Microsoft.Web.WebView2.WinForms.dll"));
        Controls.Add(new Label{Text="DailyMark™",ForeColor=Color.FromArgb(255,136,68),Font=new Font("Segoe UI",23,FontStyle.Bold),Bounds=new Rectangle(30,23,410,55)});
        sub=new Label{Bounds=new Rectangle(32,85,416,88),Text=web?"This PC is missing the Office WebView components. Install the offline browser edition instead? It uses separate storage.":"Install for this Windows account. Your existing calendar stays in place. A local backup is kept before your first save."};Controls.Add(sub);
        desktop=new CheckBox{Text="Add a desktop shortcut",Checked=true,Bounds=new Rectangle(32,174,360,32)};Controls.Add(desktop);
        install=new Button{Text=web?"Install web edition":"Install DailyMark",Bounds=new Rectangle(32,225,416,48),BackColor=Color.FromArgb(255,133,65),ForeColor=Color.Black,FlatStyle=FlatStyle.Flat};
        install.FlatAppearance.BorderSize=0;install.Click+=InstallNow;Controls.Add(install);
    }
    static void Shortcut(string location,string path){
        dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
        dynamic link=shell.CreateShortcut(Path.Combine(location,"DailyMark.lnk"));link.TargetPath=path;link.WorkingDirectory=folder;link.Description="DailyMark";link.Save();
    }
    void InstallNow(object sender,EventArgs e){
        try{
            string name=web?"DailyMark.html":"DailyMark.exe";
            string target=Path.Combine(folder,name);
            if(!web && (Process.GetProcessesByName("Daymark-2").Length>0||Process.GetProcessesByName("Daymark").Length>0||Process.GetProcessesByName("DailyMark").Length>0)){
                MessageBox.Show("Close Daymark and quit DailyMark from the tray before installing.");return;}
            Directory.CreateDirectory(folder);Copy(name);
            try{
                Shortcut(Environment.GetFolderPath(Environment.SpecialFolder.Programs),target);
                if(desktop.Checked)Shortcut(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),target);
            }catch{MessageBox.Show("Installed in "+folder+". Windows could not create a shortcut.");}
            Process.Start(new ProcessStartInfo(target){UseShellExecute=true,WorkingDirectory=folder});Close();
        }catch(Exception ex){MessageBox.Show("Setup could not finish.\n"+ex.Message,"DailyMark");}
    }
}
