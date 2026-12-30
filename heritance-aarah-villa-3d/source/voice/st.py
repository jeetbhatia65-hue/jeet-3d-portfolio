import sherpa_onnx as so,soundfile as sf,numpy as np,sys,os,time
D='/home/claude/voice6/m/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/'
def tts(th=2):
    c=so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=so.OfflineTtsSupertonicModelConfig(duration_predictor=D+'duration_predictor.int8.onnx',text_encoder=D+'text_encoder.int8.onnx',vector_estimator=D+'vector_estimator.int8.onnx',vocoder=D+'vocoder.int8.onnx',tts_json=D+'tts.json',unicode_indexer=D+'unicode_indexer.bin',voice_style=D+'voice.bin'),num_threads=th,provider='cpu'));assert c.validate();return so.OfflineTts(c)
def say(T,text,sid=0,steps=12,speed=1.0):
    g=so.GenerationConfig();g.sid=sid;g.num_steps=steps;g.speed=speed;g.extra['lang']='en';a=T.generate(text,g);return np.array(a.samples,np.float32),a.sample_rate
if __name__=='__main__':
    os.makedirs('s',exist_ok=True);T=tts();print('speakers',T.num_speakers)
    X="Good morning! And welcome, welcome to your Ocean Villa at Heritance Aarah. I'm your butler, and I'm really happy to have you here. Come along, let me show you around."
    for sid in range(10):
        t=time.time();a,sr=say(T,X,sid,16,1.0);sf.write(f's/st{sid}.wav',a,sr);print(sid,sr,round(len(a)/sr,2),'s in',round(time.time()-t,1),flush=True)
