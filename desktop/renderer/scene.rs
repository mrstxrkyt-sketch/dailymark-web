#![no_std]
#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! { loop {} }
// Canvas command interface. Colors, text and paths are supplied by the host.
#[link(wasm_import_module="env")]
extern "C" {
 fn start(palette:f64,top:f64,bottom:f64);
 fn point(x:f64,y:f64);
 fn close();
 fn disc(x:f64,y:f64,r:f64,ink:f64);
 fn rect(x:f64,y:f64,w:f64,h:f64,r:f64,ink:f64);
 fn label(index:f64,x:f64,y:f64,w:f64,size:f64,ink:f64);
 fn sine(t:f64)->f64;
 fn next()->f64;
 fn code(i:f64)->f64;
 fn frame(t:f64,x:f64,y:f64,scale:f64,opacity:f64);
 fn wave(x:f64,y:f64);
}
// module functions
#[no_mangle]
pub unsafe extern "C" fn landscape(width:f64,height:f64,sx:f64,sy:f64,radius:f64,lite:f64) {
    rect(0.0,0.0,width,height,0.0,0.0);
    disc(sx,sy,radius,1.0);
    let mut layer=0.0;
    let mut step=1.55;
    if lite>0.0 { step=2.75; }
    while layer<6.0 {
        let base=height*(0.43+layer*0.069);
        start(layer+2.0,base,height);
        point(0.0,height);
        let mut x=0.0;
        let mut noise=0.0;
        while x<=width+step {
            let ratio=x/width;
            let u=ratio-0.48;
            let ridge=sine(10.0*ratio+layer*2.43)*0.042+sine(23.0*ratio+layer*1.56)*0.019+sine(48.0*ratio+layer*2.1)*0.009;
            noise=noise*0.81+(next()-0.5)*1.6;
            let y=base+height*(0.147-u*u*0.49+ridge)+noise;
            point(x,y);
            if layer>=3.0 {
                let size=(layer-2.0)*height*(0.003+next()*0.016)*(1.0+u*u*6.0);
                let branch=step*0.57;
                point(x+branch,y-size);
                point(x+step,y+1.0);
            }
            x=x+step;
        }
        point(width,height);
        close();
        layer=layer+1.0;
    }
}
// A complete month surface. The same draw list is used for the web preview.
#[no_mangle]
pub unsafe extern "C" fn month(w:f64,h:f64,rows:f64,sel:f64,today:f64,font:f64,capacity:f64) {
    let cw=w/7.0;
    let ch=h/rows;
    let mut i=0.0;
    while i<7.0*rows {
        let row=code(i+400.0);
        let col=i-row*7.0;
        let x=col*cw;
        let y=row*ch;
        let mut bg=11.0;
        let mut fg=15.0;
        let mut radius=0.0;
        if code(100.0+i)>0.0 { bg=12.0; }
        if code(i)<1.0 { bg=10.0; fg=16.0; }
        if i==sel { bg=13.0; radius=11.0; }
        rect(x,y,cw-1.0,ch-1.0,radius,bg);
        if i==today {
           disc(x+font*1.44,y+font*1.44,font*0.99,14.0);
           fg=18.0;
        }
        label(i,x+font*1.44,y+font*1.44,cw-4.0,font,fg);
        let mut j=0.0;
        let band=font*1.52;
        while j<capacity {
            let key=500.0+i*8.0+j;
            let color=code(key);
            if color>0.0 {
                let top=y+font*2.76+j*band;
                rect(x+4.0,top,cw-9.0,band-3.0,4.0,color+20.0);
                rect(x+4.0,top,2.5,band-3.0,1.0,color+30.0);
                label(key,x+10.0,top+(band-3.0)*0.5,cw-18.0,font*0.81,color+30.0);
            }
            j=j+1.0;
        }
        i=i+1.0;
    }
}
// A finite compositor curve sampled once per transition. The platform then
// interpolates on its own presentation clock, including high-refresh displays.
#[no_mangle]
pub unsafe extern "C" fn transition(x:f64,y:f64,scale:f64,steps:f64) {
    let mut i=0.0;
    while i<=steps {
        let t=i/steps;
        let u=1.0-t;
        let ease=u*u*u*u*(1.0+0.36*t);
        let opacity=1.0-u*u*u*u*u*u;
        frame(t,x*ease,y*ease,1.0+(scale-1.0)*ease,opacity);
        i=i+1.0;
    }
}
// Pressure-sensitive ribbon tessellation.
#[no_mangle]
pub unsafe extern "C" fn ribbon(count:f64,width:f64) {
    let mut i=0.0;
    let mut force=0.5;
    while i<count {
        force=force*0.43+code(1000000.0+i)*0.57;
        let dx=code(2000000.0+i);
        let dy=code(3000000.0+i);
        let k=width*(0.11+0.82*force);
        wave(dy*k,0.0-dx*k);
        i=i+1.0;
    }
}
