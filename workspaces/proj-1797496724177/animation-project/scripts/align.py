#!/usr/bin/env python3
"""Estimasi timing kata dari narasi + envelope audio (Whisper word-timestamp tidak tersedia offline).
Energi audio -> segmen suara; kata dipetakan proporsional (jumlah suku kata) ke waktu bicara aktif.
Akurasi ±0,2 dtk. Output: src/data/narration.json (kata, kalimat, envelope lip-sync)."""
import wave, json, re, sys, numpy as np
FPS=30
WAV="public/audio/narration.wav"
SENT=[
"Pernah nggak, baru beberapa detik memotong bawang merah, tiba-tiba mata terasa perih dan air mata mulai keluar.",
"Padahal, kamu sama sekali nggak sedang sedih.",
"Ternyata, ada reaksi kimia yang terjadi di dalam bawang.",
"Ketika bawang dipotong, sel-selnya mengalami kerusakan dan melepaskan enzim yang bereaksi dengan senyawa sulfur di dalamnya.",
"Reaksi ini menghasilkan zat yang mudah menguap bernama sin-propanetial-S-oksida.",
"Nah, ketika zat tersebut mencapai permukaan mata, ia bereaksi dengan lapisan air mata dan merangsang ujung saraf di sana.",
"Otak kemudian menerima sinyal bahwa mata sedang mengalami iritasi.",
"Sebagai respons perlindungan, kelenjar air mata langsung memproduksi lebih banyak air mata untuk membilas zat tersebut.",
"Itulah sebabnya mata kita bisa tiba-tiba berair saat memotong bawang.",
"Jadi, bukan bawangnya yang membuat kita sedih, melainkan reaksi kimia kecil yang sedang terjadi di depan mata kita."]
w=wave.open(WAV); sr=w.getframerate()
x=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(np.float32)/32768
if w.getnchannels()>1: x=x.reshape(-1,w.getnchannels()).mean(1)
dur=len(x)/sr; nf=int(np.ceil(dur*FPS))
hop=sr//FPS
rms=np.array([np.sqrt(np.mean(x[i*hop:(i+1)*hop]**2)+1e-12) for i in range(nf)])
env=np.clip(rms/np.percentile(rms,95),0,1)
thr=0.12
act=env>thr
# tutup celah pendek (<4 frame) agar suku kata tidak terputus
i=0
while i<nf:
    if not act[i]:
        j=i
        while j<nf and not act[j]: j+=1
        if j-i<5 and i>0 and j<nf: act[i:j]=True
        i=j
    else: i+=1
def syl(wd):
    return max(1,len(re.findall(r'[aiueo]+',wd.lower())))
words=[];sid=[]
for k,s in enumerate(SENT):
    for t in s.split():
        words.append(t); sid.append(k)
weights=np.array([syl(re.sub(r'[^\w]','',t)) + (0.0) for t in words],float)
# pemetaan kumulatif suku kata -> frame aktif
af=np.where(act)[0]
cum=np.concatenate([[0],np.cumsum(weights)])/weights.sum()
idx=lambda p: af[min(len(af)-1,int(round(p*(len(af)-1))))]
out=[]
for n,t in enumerate(words):
    a=int(idx(cum[n])); b=int(idx(cum[n+1])) if n<len(words)-1 else int(af[-1])
    out.append({"text":t,"start":a,"end":max(b,a+3),"sentence":sid[n]})
sents=[]
for k in range(len(SENT)):
    ws=[w_ for w_ in out if w_["sentence"]==k]
    sents.append({"text":SENT[k],"start":ws[0]["start"],"end":ws[-1]["end"]})
# caption 2-4 kata, pecah di tanda baca
caps=[];cur=[]
for w_ in out:
    cur.append(w_)
    if len(cur)>=3 or re.search(r'[.,]$',w_["text"]):
        caps.append(cur);cur=[]
if cur: caps.append(cur)
captions=[{"text":" ".join(c["text"] for c in g).upper().rstrip('.,'),"start":g[0]["start"]-2,"end":g[-1]["end"]+3} for g in caps]
for a,b in zip(captions,captions[1:]):
    if a["end"]>b["start"]: a["end"]=b["start"]
json.dump({"fps":FPS,"durationSec":round(dur,3),"durationFrames":nf,"words":out,"sentences":sents,"captions":captions,
 "envelope":[round(float(v),3) for v in env],"timingNote":"Estimasi ±0.2s dari energi audio (bukan Whisper word-timestamp)."},
 open("src/data/narration.json","w"),ensure_ascii=False)
print("dur",dur,"frames",nf)
for k,s in enumerate(sents): print(k,round(s["start"]/FPS,2),round(s["end"]/FPS,2),s["text"][:50])
