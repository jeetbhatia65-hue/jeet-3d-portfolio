# Kokoro (Apache 2.0) with phoneme times
import numpy as np,onnx,onnxruntime as rt,json,os,re,sys
from onnx import helper,TensorProto
SR=24000
if not os.path.exists('kd.onnx'):
    m=onnx.load('kokoro-v1.0.onnx');m.graph.node.append(helper.make_node('Cast',['/encoder/Clip_output_0'],['duration'],to=TensorProto.INT64));m.graph.output.append(helper.make_tensor_value_info('duration',TensorProto.INT64,None));onnx.save(m,'kd.onnx')
o=rt.SessionOptions();o.intra_op_num_threads=os.cpu_count();S=rt.InferenceSession('kd.onnx',o,providers=['CPUExecutionProvider']);VO=np.load('voices-v1.0.bin')
import kokoro_onnx;VOC=json.load(open(os.path.dirname(kokoro_onnx.__file__)+'/config.json'))['vocab']
def style(v): # 'bm_george:.7+bm_fable:.3'
    r=0
    for p in v.split('+'):
        n,*w=p.split(':');r=r+VO[n]*(float(w[0]) if w else 1)
    return r
def say(ps,voice='bm_george',speed=1.):
    t=[VOC[c] for c in ps if c in VOC];ch=[c for c in ps if c in VOC];st=style(voice)[min(len(t),509)-1].reshape(1,256).astype(np.float32)
    a,d=S.run(None,{'tokens':np.array([[0,*t,0]],np.int64),'style':st,'speed':np.array([speed],np.float32)});a=a.ravel();d=d.ravel();k=len(a)/max(d.sum(),1)
    e=np.cumsum(d)*k/SR;return a,[(c,float(e[i]),float(e[i+1])) for i,c in enumerate(ch)]
if __name__=='__main__':
    from g2p import G
    import soundfile as sf,time
    os.makedirs('t',exist_ok=True)
    T="Good morning, and welcome to your Ocean Villa at Heritance Aarah. I am your butler, and it is my pleasure to show you around. Please, follow me."
    ps,_=G(T)
    for v in sys.argv[1:]:
        t0=time.time();a,p=say(ps,v,.92);sf.write(f't/{v.replace(":","").replace("+","_")}.wav',a,SR);print(v,round(len(a)/SR,2),'s',round(time.time()-t0,1),'s',p[:3])
