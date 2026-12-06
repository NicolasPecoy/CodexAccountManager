$ErrorActionPreference='Stop'
Add-Type @'
using System;
using System.Diagnostics;
using System.Text;
using System.Runtime.InteropServices;
public static class InputProbe {
 public delegate bool Callback(IntPtr h,IntPtr p);
 public struct Rect{public int Left,Top,Right,Bottom;}
 public struct GuiInfo{public int Size,Flags;public IntPtr Active,Focus,Capture,MenuOwner,MoveSize,Caret;public Rect CaretRect;}
 [DllImport("user32.dll")]public static extern bool EnumWindows(Callback c,IntPtr p);
 [DllImport("user32.dll")]public static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);
 [DllImport("user32.dll")]public static extern bool IsWindowVisible(IntPtr h);
 [DllImport("user32.dll")]public static extern bool IsWindowEnabled(IntPtr h);
 [DllImport("user32.dll")]public static extern bool IsHungAppWindow(IntPtr h);
 [DllImport("user32.dll")]public static extern bool GetGUIThreadInfo(uint t,ref GuiInfo g);
 [DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")]public static extern IntPtr GetWindow(IntPtr h,uint c);
 [DllImport("user32.dll")]public static extern IntPtr GetLastActivePopup(IntPtr h);
 [DllImport("user32.dll")]public static extern IntPtr SendMessageTimeout(IntPtr h,uint m,IntPtr w,IntPtr l,uint f,uint t,out IntPtr r);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)]public static extern int GetClassName(IntPtr h,StringBuilder c,int n);
 public static void Inspect(){EnumWindows((h,p)=>{uint pid;var thread=GetWindowThreadProcessId(h,out pid);try{var process=Process.GetProcessById((int)pid);if(process.ProcessName!="ChatGPT")return true;var cls=new StringBuilder(128);GetClassName(h,cls,128);if(cls.ToString()!="Chrome_WidgetWin_1")return true;var gui=new GuiInfo();gui.Size=Marshal.SizeOf(gui);GetGUIThreadInfo(thread,ref gui);IntPtr result;bool responds=SendMessageTimeout(h,0,IntPtr.Zero,IntPtr.Zero,2,300,out result)!=IntPtr.Zero;Console.WriteLine("pid="+pid+" hwnd="+h+" visible="+IsWindowVisible(h)+" enabled="+IsWindowEnabled(h)+" hung="+IsHungAppWindow(h)+" responds="+responds+" foreground="+(GetForegroundWindow()==h)+" active="+gui.Active+" focus="+gui.Focus+" flags="+gui.Flags+" owner="+GetWindow(h,4)+" popup="+GetLastActivePopup(h));}catch{}return true;},IntPtr.Zero);}
}
'@
[InputProbe]::Inspect()
