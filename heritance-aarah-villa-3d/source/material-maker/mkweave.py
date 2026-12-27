import json,sys
G=['''float wv_prof(float t,float w,float k){float d=abs(t-0.5)*2.0/w;return d<1.0?pow(1.0-pow(d,k),0.5):0.0;}''',
'''vec4 wv_one(vec2 p,float along,float across,float id,float over,float w){
 // one flat strand: along = position on its length (cells), across = 0..1 inside its lane
 float r=rand(vec2(id*0.137+0.31,id*0.071+0.77));
 float shift=(r-0.5)*0.05;float ww=w*(0.95+0.08*rand(vec2(id*0.21,0.13)));
 float c=wv_prof(across+shift,ww,3.2);
 float wave=0.5+0.5*cos(3.14159265*(along-0.5)+(over>0.5?0.0:3.14159265));
 wave=smoothstep(0.05,0.95,wave);
 float h=c>0.0?(0.16+0.62*wave+0.22*c)*step(0.001,c):0.0;
 return vec4(h,r,c,wave);}''',
'''vec4 wv_all(vec2 uv,float n,float w,out float hor){
 vec2 p=uv*n;vec2 i=mod(floor(p),n);vec2 f=fract(p);
 float eH=mod(i.y,2.0),eV=mod(i.x+1.0,2.0);
 vec4 H=wv_one(p,p.x,f.y,i.y+1.0,eH,w);
 vec4 V=wv_one(p,p.y,f.x,i.x+101.0,eV,w);
 hor=H.x>=V.x?1.0:0.0;return H.x>=V.x?H:V;}''']
code='''float $(name_uv)_hor;vec4 $(name_uv)_w=wv_all($uv,$n,$w,$(name_uv)_hor);
vec2 $(name_uv)_q=$(name_uv)_hor>0.5?$uv:$uv.yx;
float $(name_uv)_fib=0.5+0.5*sin(($(name_uv)_q.y*$n*34.0)+6.0*rand(vec2(floor($(name_uv)_q.y*$n*34.0/6.2831),$(name_uv)_w.y)));
float $(name_uv)_ao=smoothstep(0.05,0.80,$(name_uv)_w.x);'''
node=dict(name='weave',type='shader',node_position=dict(x=0,y=0),seed_int=0,parameters=dict(n=24,w=0.96),
 shader_model=dict(name='Woven strands',code=code,**{'global':G},instance='',inputs=[],longdesc='Flat outdoor-wicker strands, over and under',shortdesc='Woven strands',
  parameters=[dict(name='n',label='Strands',type='float',min=2,max=64,step=2,default=24,control='None'),dict(name='w',label='Strand width',type='float',min=.3,max=1,step=.01,default=.96,control='None')],
  outputs=[dict(type='f',f='clamp($(name_uv)_w.x+0.012*$(name_uv)_fib,0.0,1.0)',shortdesc='Height'),
   dict(type='rgb',rgb='vec3(0.150,0.150,0.166)*mix(0.72,1.30,$(name_uv)_w.y)*mix(0.16,1.0,$(name_uv)_ao)*(0.94+0.12*$(name_uv)_fib)',shortdesc='Colour'),
   dict(type='f',f='mix(0.62,0.34,$(name_uv)_ao)+0.05*$(name_uv)_fib',shortdesc='Roughness')]))
nm=dict(name='normal',type='normal_map2',node_position=dict(x=260,y=120),parameters=dict(buffer=1,param2=0,size=10,strength=float(sys.argv[1]) if len(sys.argv)>1 else 1.0))
mat=dict(name='Material',type='material',node_position=dict(x=520,y=0),parameters=dict(albedo_color=dict(a=1,b=1,g=1,r=1,type='Color'),ao_light_affect=1,depth_scale=.5,emission_energy=1,metallic=0,normal_scale=1,resolution=1,roughness=1,size=10,subsurf_scatter_strength=0))
C=lambda a,p,b,q:dict([('from',a),('from_port',p),('to',b),('to_port',q)])
json.dump(dict(connections=[C('weave',0,'normal',0),C('weave',1,'Material',0),C('weave',2,'Material',2),C('normal',0,'Material',4)],label='Graph',name='resort_wicker',longdesc='',shortdesc='',node_position=dict(x=0,y=0),nodes=[node,nm,mat],parameters={},type='graph'),open('resort_wicker.ptex','w'),indent=1)
