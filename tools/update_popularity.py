#!/usr/bin/env python3
"""Aggregate public Scout distribution into anonymous opening-prefix frequencies."""
import hashlib, json, sqlite3, urllib.request, sys, time
from pathlib import Path
from datetime import datetime, timezone
ROOT=Path(__file__).resolve().parents[1]
API="https://othello-scout-api.othello-scout-collector.workers.dev/api/distribution"
def sha(x): return hashlib.sha256(x).hexdigest()
def get(path):
    for attempt in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(API+path,headers={"User-Agent":"OpeningAtlas/1.0"}),timeout=60) as r:
                return r.read(),r.headers
        except Exception:
            if attempt==2: raise
            time.sleep(2**attempt)
def manifest():
    return json.loads(get("/manifest")[0])
def parse_moves(seq):
    return bytes(i for i in seq if i!=-1)
def opening_prefix(e):
    moves=e["moves"][:e.get("openingLength",len(e["moves"]))]
    return " ".join(moves),bytes((int(m[1])-1)*8+ord(m[0])-97 for m in moves if m!="pass")
def ingest(db,m):
    files=m["files"]
    dataset=json.dumps(m["dataset"],sort_keys=True)
    db.executescript("CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY,v TEXT);CREATE TABLE IF NOT EXISTS files(id TEXT PRIMARY KEY,hash TEXT);CREATE TABLE IF NOT EXISTS games(source TEXT,id TEXT,hash TEXT,moves BLOB,eligible INTEGER,PRIMARY KEY(source,id));")
    known=dict(db.execute("SELECT id,hash FROM files"))
    old=db.execute("SELECT v FROM meta WHERE k='dataset'").fetchone()
    if not old or old[0]!=dataset or any(not any(f["id"]==k and f["hash"]==v for f in files) for k,v in known.items()):
        with db:
            db.execute("DELETE FROM files");db.execute("DELETE FROM games");db.execute("INSERT OR REPLACE INTO meta VALUES('dataset',?)",(dataset,))
        known={}
    for f in sorted(files,key=lambda x:x["sequence"]):
        if f["id"] in known: continue
        if f["format"]!="ndjson": raise ValueError("Unsupported distribution format")
        offset=0;chain="0"*64;rows=0
        with db:
            while offset<f["size"]:
                raw,headers=get("/files/"+f["id"]+"/part?offset="+str(offset))
                digest=sha(raw)
                if headers["X-Part-SHA256"]!=digest or not raw.endswith(b"\n") or not raw: raise ValueError("Invalid part")
                chain=sha((chain+":"+digest).encode())
                nxt=int(headers["X-Next-Offset"])
                if nxt!=offset+len(raw) or nxt>f["size"]: raise ValueError("Invalid offset")
                for line in raw.splitlines():
                    item=json.loads(line);source,id=item["source"],item["id"];record=item["record"];hash_=item["hash"]
                    previous=db.execute("SELECT hash FROM games WHERE source=? AND id=?",(source,id)).fetchone()
                    if (previous[0] if previous else None)!=item.get("previous_hash"): raise ValueError("Revision mismatch")
                    if record is None:
                        if hash_!=sha(("!"+source+":"+id).encode()):raise ValueError("Bad tombstone")
                        moves=None;eligible=0
                    else:
                        if sha(record.encode())!=hash_:raise ValueError("Bad record hash")
                        g=json.loads(record)
                        if (g["source"],g["id"])!=(source,id):raise ValueError("Identity mismatch")
                        moves=parse_moves(g["moves"])
                        if moves and moves[0]!=37:raise ValueError("Not F5 normalized")
                        eligible=int(source=="quest" and g["mode"] in (1,5) and (g.get("br") or 0)>=2000 and (g.get("wr") or 0)>=2000 and bool(moves))
                    db.execute("INSERT OR REPLACE INTO games VALUES(?,?,?,?,?)",(source,id,hash_,moves,eligible));rows+=1
                offset=nxt
            if chain!=f["hash"] or rows!=f["records"]:raise ValueError("File integrity mismatch")
            db.execute("INSERT INTO files VALUES(?,?)",(f["id"],f["hash"]))
def aggregate(db,entries):
    prefixes={}
    for e in entries:
        if e["game"]=="othello" and not e.get("excludedReason"):
            p,b=opening_prefix(e);prefixes.setdefault(b,[]).append((e["id"],p))
    counts={b:0 for b in prefixes};lengths=sorted(set(map(len,prefixes)));total=0
    for (moves,) in db.execute("SELECT moves FROM games WHERE eligible=1"):
        total+=1
        for n in lengths:
            if len(moves)<n:break
            p=moves[:n]
            if p in counts:counts[p]+=1
    out={}
    for p,items in prefixes.items():
        for id,s in items:out[id]={"prefix":s,"count":counts[p],"rate":counts[p]/total if total else 0}
    return total,out
def main():
    cache=ROOT/".scout-cache";cache.mkdir(exist_ok=True)
    m=manifest()
    if m["version"]!=2:raise ValueError("Unsupported manifest version")
    with sqlite3.connect(cache/"games.sqlite") as db:
        ingest(db,m)
        entries=json.loads((ROOT/"data.js").read_text(encoding="utf8").split("=",1)[1].strip().rstrip(";"))
        total,rows=aggregate(db,entries)
        if manifest()["sequence"]!=m["sequence"]:raise ValueError("Manifest changed during aggregation")
    payload={"version":1,"minRating":2000,"total":total,"generatedAt":datetime.now(timezone.utc).isoformat(),"entries":rows}
    target=ROOT/"popularity.json"
    tmp=target.with_suffix(".tmp");tmp.write_text(json.dumps(payload,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf8");tmp.replace(target)
    print("Eligible games:",total,"opening prefixes:",len(rows))
if __name__=="__main__":main()
