import spacy.util,subprocess,sys,json
if not spacy.util.is_package('en_core_web_sm'):
    r=subprocess.run([sys.executable,'-m','pip','install','--break-system-packages','-q','--no-deps','https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.8.0/en_core_web_sm-3.8.0-py3-none-any.whl'],capture_output=True,text=True);print(r.stderr[-300:])
import espeakng_loader,os
os.environ['PHONEMIZER_ESPEAK_LIBRARY']=espeakng_loader.get_library_path();os.environ['ESPEAK_DATA_PATH']=espeakng_loader.get_data_path()
from misaki import en,espeak
from phonemizer.backend.espeak.wrapper import EspeakWrapper
EspeakWrapper.set_library(espeakng_loader.get_library_path())
try: EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
except Exception as e: print(e)
fb=espeak.EspeakFallback(british=True);G=en.G2P(trf=False,british=True,fallback=fb)
if __name__=='__main__':
    for k,v in json.load(open('script.json')).items():
        ps,tk=G(v);print(k,'|',ps)
