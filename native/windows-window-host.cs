using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

public static class AccountWindows {
  public struct Rect { public int Left, Top, Right, Bottom; }
  public class WindowInfo {
    public string handle; public int pid; public bool visible; public bool minimized; public bool enabled; public bool responsive; public bool inputReady; public bool onScreen;
    public int x, y, width, height;
  }
  public class Snapshot {
    public WindowInfo[] windows; public string foregroundWindow; public int foregroundPid;
    public string attachedWindow; public int attachedPid; public string ownerWindow;
    public WindowInfo dock;
  }
  private delegate bool EnumCallback(IntPtr handle, IntPtr parameter);
  [DllImport("user32.dll")] private static extern bool EnumWindows(EnumCallback callback, IntPtr parameter);
  [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr handle, out uint pid);
  [DllImport("user32.dll")] private static extern bool IsWindow(IntPtr handle);
  [DllImport("user32.dll")] private static extern bool IsWindowVisible(IntPtr handle);
  [DllImport("user32.dll")] private static extern bool IsIconic(IntPtr handle);
  [DllImport("user32.dll")] private static extern bool IsWindowEnabled(IntPtr handle);
  [DllImport("user32.dll", EntryPoint="GetWindowLongPtrW")] private static extern IntPtr GetWindowLongPtr(IntPtr handle, int index);
  [DllImport("user32.dll")] private static extern IntPtr SendMessageTimeout(IntPtr handle,uint message,IntPtr wparam,IntPtr lparam,uint flags,uint timeout,out IntPtr result);
  [DllImport("user32.dll")] private static extern bool GetGUIThreadInfo(uint thread, ref GuiInfo info);
  [DllImport("user32.dll")] private static extern bool IsChild(IntPtr parent,IntPtr child);
  private struct GuiInfo { public int Size,Flags; public IntPtr Active,Focus,Capture,MenuOwner,MoveSize,Caret; public Rect CaretRect; }
  [DllImport("user32.dll")] private static extern bool GetWindowRect(IntPtr handle, out Rect rect);
  [DllImport("user32.dll")] private static extern IntPtr MonitorFromRect(ref Rect rect, uint flags);
  [DllImport("user32.dll", CharSet=CharSet.Auto)] private static extern bool GetMonitorInfo(IntPtr monitor, ref MonitorInfo info);
  private struct MonitorInfo { public int Size; public Rect Monitor, Work; public uint Flags; }
  private static Rect WorkArea(Rect rect) {
    var info=new MonitorInfo(); info.Size=Marshal.SizeOf(typeof(MonitorInfo));
    if(!GetMonitorInfo(MonitorFromRect(ref rect,2),ref info)) throw new Exception("Display work area is unavailable.");
    return info.Work;
  }
  private static bool Reachable(Rect rect) {
    var work=WorkArea(rect);
    return Math.Min(rect.Right,work.Right)-Math.Max(rect.Left,work.Left)>=128 && rect.Top>=work.Top-8 && rect.Top+32<=work.Bottom;
  }
  private static void RecoverPosition(IntPtr handle) {
    Rect rect; if(!GetWindowRect(handle,out rect) || Reachable(rect)) return;
    var work=WorkArea(rect);
    int width=Math.Min(Math.Max(rect.Right-rect.Left,400),work.Right-work.Left-16);
    int height=Math.Min(Math.Max(rect.Bottom-rect.Top,300),work.Bottom-work.Top-16);
    SetWindowPos(handle,IntPtr.Zero,work.Left+8,work.Top+8,width,height,0x0004|0x0010|0x4000);
  }
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] private static extern int GetClassName(IntPtr handle, StringBuilder value, int length);
  [DllImport("user32.dll")] private static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] private static extern IntPtr GetAncestor(IntPtr handle, uint flags);
  [DllImport("user32.dll")] private static extern IntPtr GetWindow(IntPtr handle, uint command);
  [DllImport("user32.dll")] private static extern bool ShowWindowAsync(IntPtr handle, int command);
  [DllImport("user32.dll")] private static extern bool SetForegroundWindow(IntPtr handle);
  [DllImport("user32.dll")] private static extern bool BringWindowToTop(IntPtr handle);
  [DllImport("user32.dll")] private static extern bool SetWindowPos(IntPtr handle, IntPtr after, int x, int y, int width, int height, uint flags);
  [DllImport("user32.dll")] private static extern uint GetDpiForWindow(IntPtr handle);
  [DllImport("user32.dll")] private static extern IntPtr SetThreadDpiAwarenessContext(IntPtr context);
  [DllImport("dwmapi.dll")] private static extern int DwmGetWindowAttribute(IntPtr handle, int attribute, out Rect rect, int size);
  private static readonly object Gate = new object();
  private static HashSet<int> profilePids = new HashSet<int>();
  private static Dictionary<int, IntPtr> lastWindows = new Dictionary<int, IntPtr>();
  private static IntPtr dock = IntPtr.Zero, host = IntPtr.Zero;
  private static Timer timer;
  public static void Configure(int[] pids) { lock(Gate) { profilePids = new HashSet<int>(pids ?? new int[0]); } }
  private static int Pid(IntPtr handle) { uint pid; GetWindowThreadProcessId(handle, out pid); return (int)pid; }
  private static bool MainWindow(IntPtr handle) {
    if (!IsWindow(handle) || !profilePids.Contains(Pid(handle))) return false;
    // Chromium also creates invisible/input-transparent auxiliary windows with
    // this class. They are not account windows and must never be activated.
    long extended=GetWindowLongPtr(handle,-20).ToInt64();
    if ((extended & (0x20L|0x80L|0x08000000L))!=0) return false;
    var name = new StringBuilder(128); GetClassName(handle, name, name.Capacity);
    return name.ToString() == "Chrome_WidgetWin_1";
  }
  private static WindowInfo Info(IntPtr handle) {
    try { SetThreadDpiAwarenessContext(new IntPtr(-4)); } catch(EntryPointNotFoundException) {}
    if (handle == IntPtr.Zero || !IsWindow(handle)) return null;
    Rect rect; GetWindowRect(handle, out rect);
    IntPtr result; bool responsive=SendMessageTimeout(handle,0,IntPtr.Zero,IntPtr.Zero,2,250,out result)!=IntPtr.Zero;
    uint ignored; var thread=GetWindowThreadProcessId(handle,out ignored);
    var gui=new GuiInfo(); gui.Size=Marshal.SizeOf(typeof(GuiInfo));
    bool focused=GetGUIThreadInfo(thread,ref gui) && (gui.Focus==handle || IsChild(handle,gui.Focus));
    bool enabled=IsWindowEnabled(handle);
    return new WindowInfo { handle=handle.ToInt64().ToString(), pid=Pid(handle), visible=IsWindowVisible(handle), minimized=IsIconic(handle), enabled=enabled, responsive=responsive,
      onScreen=Reachable(rect), inputReady=enabled && responsive && focused && GetForegroundWindow()==handle && Reachable(rect),
      x=rect.Left, y=rect.Top, width=rect.Right-rect.Left, height=rect.Bottom-rect.Top };
  }
  private static List<WindowInfo> Windows() {
    var windows = new List<WindowInfo>();
    EnumWindows(delegate(IntPtr h, IntPtr p) { if (MainWindow(h)) windows.Add(Info(h)); return true; }, IntPtr.Zero);
    return windows;
  }
  private static void RememberForeground() {
    var active = GetForegroundWindow();
    if (MainWindow(active)) { host=active; lastWindows[Pid(active)] = active; }
  }
  public static Snapshot State() {
    lock(Gate) {
      RememberForeground();
      var foreground = GetForegroundWindow();
      return new Snapshot { windows=Windows().ToArray(), foregroundWindow=foreground.ToInt64().ToString(), foregroundPid=Pid(foreground), attachedWindow=host.ToInt64().ToString(), attachedPid=Pid(host), ownerWindow=(dock==IntPtr.Zero?IntPtr.Zero:GetWindow(dock,4)).ToInt64().ToString(), dock=Info(dock) };
    }
  }
  public static WindowInfo Focus(int pid) {
    IntPtr target = IntPtr.Zero;
    lock(Gate) {
      if (!profilePids.Contains(pid)) throw new Exception("Unknown profile process.");
      RememberForeground();
      IntPtr previous;
      if (lastWindows.TryGetValue(pid, out previous) && MainWindow(previous) && IsWindowVisible(previous)) target=previous;
      if (target==IntPtr.Zero) foreach(var window in Windows()) if(window.pid==pid) {
        target=new IntPtr(long.Parse(window.handle)); if(window.visible) break;
      }
    }
    if (target==IntPtr.Zero) throw new Exception("Profile window was not found.");
    // Hidden windows must be opened by the app's own activation handler; forcing
    // them visible can leave Chromium's renderer/input state suspended.
    if(!IsWindowVisible(target)) throw new Exception("Account activation is still pending.");
    if(IsIconic(target)) ShowWindowAsync(target,9);
    for(int attempt=0;attempt<12;attempt++) {
      RecoverPosition(target);
      BringWindowToTop(target); SetForegroundWindow(target);
      Thread.Sleep(75);
      var info=Info(target);
      if(info.inputReady && info.visible && !info.minimized) {
        lock(Gate) { host=target; lastWindows[pid]=target; Tick(null); }
        return info;
      }
    }
    throw new Exception("Profile window could not be activated.");
  }
  public static void Attach(string handle) {
    lock(Gate) {
      dock=new IntPtr(long.Parse(handle));
      if (!IsWindow(dock)) throw new Exception("Switcher window was not found.");
      if(timer==null) timer=new Timer(Tick,null,0,100);
      Tick(null);
    }
  }
  private static void Tick(object unused) {
    lock(Gate) {
      try { SetThreadDpiAwarenessContext(new IntPtr(-4)); } catch(EntryPointNotFoundException) {}
      if(dock==IntPtr.Zero || !IsWindow(dock)) return;
      RememberForeground();
      var foreground=GetForegroundWindow();
      bool related = foreground==host || foreground==dock || GetAncestor(foreground,3)==host;
      if(!MainWindow(host) || !related || !IsWindowVisible(host) || IsIconic(host)) { if(IsWindowVisible(dock)) ShowWindowAsync(dock,0); return; }
      // Keep input queues independent. Cross-process ownership implicitly joins
      // them and can block mouse/keyboard input in Chromium's host window.
      Rect rect;
      if(DwmGetWindowAttribute(host,9,out rect,Marshal.SizeOf(typeof(Rect)))!=0) GetWindowRect(host,out rect);
      double scale=Math.Max(1.0,GetDpiForWindow(host)/96.0);
      int width=(int)(300*scale),height=(int)(34*scale),inset=(int)(146*scale);
      int x=Math.Max(rect.Left+8,rect.Right-inset-width), y=rect.Top+(int)(2*scale);
      Rect current; GetWindowRect(dock,out current);
      if(current.Left!=x || current.Top!=y || current.Right-current.Left!=width || current.Bottom-current.Top!=height || !IsWindowVisible(dock))
        SetWindowPos(dock,new IntPtr(-1),x,y,width,height,0x0010|0x0040|0x4000);
    }
  }
  public static void Detach() {
    lock(Gate) {
      if(timer!=null) { timer.Dispose(); timer=null; }
      if(dock!=IntPtr.Zero && IsWindow(dock)) ShowWindowAsync(dock,0);
      dock=IntPtr.Zero;
    }
  }
  public static WindowInfo Move(string handle,int x,int y) {
    var h=new IntPtr(long.Parse(handle)); lock(Gate) { if(!MainWindow(h)) throw new Exception("Unknown profile window."); }
    SetWindowPos(h,IntPtr.Zero,x,y,0,0,0x0001|0x0004|0x0010); Thread.Sleep(150); return Info(h);
  }
  public static void Minimize(string handle) {
    var h=new IntPtr(long.Parse(handle)); lock(Gate) { if(!MainWindow(h)) throw new Exception("Unknown profile window."); }
    ShowWindowAsync(h,6);
  }
  public static void Hide(string handle) {
    var h=new IntPtr(long.Parse(handle)); lock(Gate) { if(!MainWindow(h)) throw new Exception("Unknown profile window."); }
    ShowWindowAsync(h,0);
  }
}
