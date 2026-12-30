import sherpa_onnx as so,soundfile as sf,numpy as np,time,sys,os,librosa
D='/home/claude/voice6/m/sherpa-onnx-pocket-tts-int8-2026-01-26/'
def tts(th=2):
    c=so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(pocket=so.OfflineTtsPocketModelConfig(lm_flow=D+'lm_flow.int8.onnx',lm_main=D+'lm_main.int8.onnx',encoder=D+'encoder.onnx',decoder=D+'decoder.int8.onnx',text_conditioner=D+'text_conditioner.onnx',vocab_json=D+'vocab.json',token_scores_json=D+'token_scores.json'),num_threads=th,provider='cpu'));assert c.validate();return so.OfflineTts(c)
def say(T,text,ref,sr,steps=5,temp=.7,seed=1,speed=1.,maxref=12):
    g=so.GenerationConfig();g.reference_audio=ref;g.reference_sample_rate=sr;g.num_steps=steps;g.speed=speed;g.extra['max_reference_audio_len']=str(maxref);g.extra['temperature']=str(temp);g.extra['seed']=str(seed);a=T.generate(text,g);return np.array(a.samples,np.float32),a.sample_rate
