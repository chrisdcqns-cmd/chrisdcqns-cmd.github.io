import sys
# Faux script Google commun (mêmes règles que Code.gs : syncPush_, syncPull_, chk) + commandes de test
import http.server, json, urllib.parse, threading, time, re
import os
S={"bil":{}, "fastv":os.environ.get("MOCK_FAST","1")!="0", "ps":{}, "pulls":0, "fastpulls":0, "drop":{}, "dseq":0, "rows":{}, "seq":0, "fail":False, "old":False, "nochk":False, "posts":0}
KEY="CLE"
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def _send(self,code,body,ct="text/javascript"):
        b=body.encode("utf-8"); self.send_response(code); self.send_header("Content-Type",ct+";charset=utf-8"); self.send_header("Access-Control-Allow-Origin","*"); self.send_header("Content-Length",str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        u=urllib.parse.urlparse(self.path); p={k:v[0] for k,v in urllib.parse.parse_qs(u.query,keep_blank_values=True).items()}
        if u.path=="/ctl":
            if "fast" in p: S["fastv"]=p["fast"]=="1"
            for k in ("fail","old","nochk"):
                if k in p: S[k]=p[k]=="1"
            if "reset" in p: S["rows"]={}; S["seq"]=0; S["posts"]=0; S["ps"]={}; S["pulls"]=0; S["fastpulls"]=0
            if "delay" in p: S["delay"]=float(p["delay"])
            if "down" in p: S["down"]=p["down"]=="1"
            if "sauvj" in p: S["sauvj"]=int(p["sauvj"])
            if "sauvjours" in p: S["sauvjours"]=int(p["sauvjours"])
            return self._send(200,json.dumps({"n":len(S["rows"]),"keys":sorted(S["rows"]),"posts":S["posts"],"pulls":S["pulls"],"fastpulls":S["fastpulls"],"u":{k:v[1] for k,v in S["rows"].items()}}),"application/json")
        if S.get("delay"): time.sleep(S["delay"])
        if S.get("down"): return self._send(500,"erreur")
        res={"ok":True,"app":"EPS commun","keyOk":p.get("key")==KEY}
        if "bil" in p: res["bil"]=[{"id":k,"parts":v,"t":""} for k,v in S["bil"].items() if k.startswith(p["bil"]+"|")]; res["bilv"]=1
        if "dropchk" in p: res["drop"]=(S["drop"].get(p["dropchk"]) or [0,""])[1][:16]
        if res["keyOk"] and "drops" in p:
            since=int(float(p.get("since") or 0)); rows=sorted([(v[0],k,0,v[1]) for k,v in S["drop"].items() if v[0]>since]); res.update({"drops":[list(r) for r in rows[:300]],"more":len(rows)>300})
        if res["keyOk"]:
            res["sync"]=1; res["dropv"]=1; res["aiv"]=3
            if "sauvjours" in S: res["sauv"]=int(time.time()*1000)-S["sauvjours"]*86400000; res["sauvj"]=S.get("sauvj",0)
            if not S["old"]: res["chkv"]=1
            if "chk" in p and not S["old"]:
                if S["nochk"]: return self._send(500,"erreur")
                ks=json.loads(p["chk"]); res["chk"]={k:S["rows"][k][1] for k in ks if k in S["rows"]}
            # ⚡ même chose que Code.gs (05/12/2026) : fastv, chg, relevé rapide par préfixe
            okp=lambda q: bool(re.match(r'^[^|:]{1,40}\|$',q) or re.match(r'^[^|:]{1,3}:$',q))
            if S["fastv"]: res["fastv"]=1
            if S["fastv"] and "chg" in p:
                L=json.loads(p["chg"]); res["chg"]=[x[0] for x in L if not (float(x[1] or 0)>=S["seq"]) and (not okp(x[0]) or S["ps"].get(x[0]) is None or S["ps"][x[0]]>float(x[1] or 0))]
            if "pull" in p:
                S["pulls"]+=1
                since=int(float(p.get("since") or 0)); pre=p.get("pre") or ""
                if S["fastv"] and okp(pre) and S["ps"].get(pre) is not None and S["ps"][pre]<=since and since<S["seq"]:
                    S["fastpulls"]+=1; res.update({"seq":since,"recs":[],"more":False,"fast":1}); cb=p.get("callback"); body=json.dumps(res); return self._send(200,(cb+"("+body+")") if cb else body)
                rows=sorted([(v[0],k,v[1],v[2],v[3]) for k,v in S["rows"].items() if v[0]>since and k.startswith(pre)])
                res.update({"seq":S["seq"],"recs":[list(r) for r in rows[:300]],"more":len(rows)>300})
        cb=p.get("callback"); body=json.dumps(res); self._send(200,(cb+"("+body+")") if cb else body)
    def do_POST(self):
        n=int(self.headers.get("Content-Length") or 0); raw=self.rfile.read(n); S["posts"]+=1
        if S["fail"]: return self._send(500,"Service invoked too many times")
        try: d=json.loads(raw)
        except Exception: return self._send(200,"{}")
        if d.get("drop"):
            S["dseq"]+=1; S["drop"][str(d["drop"].get("k"))]=[S["dseq"],str(d["drop"].get("x"))]
        if d.get("key")==KEY and d.get("bil"):
            for x in d["bil"].get("put",[]): S["bil"][str(x["id"])]=x.get("parts",[])
            for i in d["bil"].get("del",[]): S["bil"].pop(str(i),None)
        if d.get("key")==KEY and d.get("sync"):
            for r in d["sync"].get("recs",[]):
                k=str(r.get("k") or ""); u=float(r.get("u") or 0)
                if not k: continue
                ex=S["rows"].get(k)
                if ex and u<ex[1]: continue
                S["seq"]+=1
                i=k.find("|"); j=k.find(":")
                if 0<i<=40: S["ps"][k[:i+1]]=S["seq"]
                if 0<j<=3 and (i<0 or j<i): S["ps"][k[:j+1]]=S["seq"]
                S["rows"][k]=[S["seq"],u,1 if r.get("d") else 0,"" if r.get("d") else str(r.get("x") or "")]
        self._send(200,"{}","application/json")
class SrvCalme(http.server.ThreadingHTTPServer):
    def handle_error(self, request, client_address):  # navigateur qui coupe une réponse lente : rien à signaler (13/12/2026)
        if isinstance(sys.exc_info()[1], (BrokenPipeError, ConnectionResetError)): return
        super().handle_error(request, client_address)
SrvCalme(("127.0.0.1",8899),H).serve_forever()
