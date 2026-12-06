import json
from pathlib import Path
D=[]
def add(g,name,cat,moves,desc,source,aliases=''):
 D.append(dict(id=f'{g}-{sum(x["game"]==g for x in D)+1}',game=g,name=name,category=cat,moves=moves.split(),description=desc,source=source,aliases=aliases))
G='https://onlinegames.net/go/openings/'
for name,moves,desc in [('星','d4','隅の四線同士の交点。布石の入口。'),('小目','d3','三線と四線の交点。向きのある隅の構え。'),('三々','c3','隅の三線同士の交点。'),('高目','e4','四線と五線の交点。外側を重視する入口。'),('目外し','e3','三線と五線の交点。'),('星への三々入り','d4 c3','星に対する侵入の入口。続く定石は周囲の状況で選ぶ。'),('星への小ゲイマガカリ','d4 f3','星からケイマの位置にかかる。'),('小目への小ゲイマガカリ','d3 f4','小目に対する低いかかりの代表的な形。'),('小目への一間高ガカリ','d3 f3','小目への高ガカリの入口。')]:
 # small ko-moku low is f4? for d3 bottom-left approach from right: f3 low, f4 high (and small knight d3->f4). high approach from same side f4? verify rather than guess; omit uncertain last two
 if name.startswith('小目への'):continue
 add('go',name,'定石の入口' if len(moves.split())>1 else '布石の入口',moves,desc,G)
S='https://shogijoseki.com/site-map'
for name,moves,desc,alias in [
('四間飛車','7g7f 3c3d 6g6f 8c8d 2h6h 8d8e 8h7g 7a6b 5i4h 5a4b 4h3h 4b3b 3h2h','角道を閉じ、飛車を6筋に振る代表例。','振り飛車 美濃囲い'),
('三間飛車','7g7f 8c8d 2h7h','先手が飛車を7筋へ振る出だし。','振り飛車'),
('先手中飛車','5g5f 8c8d 2h5h','中央に飛車を振る入口。','振り飛車 ゴキゲン'),
('ゴキゲン中飛車','7g7f 3c3d 2g2f 5c5d 2f2e 8b5b','後手が5筋に飛車を振る。','中飛車'),
('石田流','7g7f 3c3d 7f7e 8c8d 2h7h 7a6b 5i4h 5a4b 4h3h 4b3b 7h7f','7筋の歩を進め、飛車を浮く形。','三間飛車'),
('向かい飛車','7g7f 3c3d 6g6f 8c8d 8h7g 7a6b 2h8h','相手の飛車と向き合う筋へ振る。','振り飛車'),
('角換わり','7g7f 8c8d 2g2f 8d8e 8h7g 3c3d 7i8h 2b7g+ 8h7g','角を交換して進める戦型の一例。','居飛車'),
('横歩取り','7g7f 3c3d 2g2f 8c8d 2f2e 8d8e 6i7h 4a3b 2e2d 2c2d 2h2d 8e8f 8g8f 8b8f 2d3d','先手が3四の横歩を取る基本の入口。','居飛車'),
('相掛かり','2g2f 8c8d 2f2e 8d8e 6i7h 4a3b 2e2d 2c2d 2h2d','双方が飛車先を伸ばす戦型。','居飛車'),
('矢倉','7g7f 8c8d 6i7h 3c3d 6g6f 7a6b 7i6h','矢倉を目指す序盤の一例。','居飛車')]: add('shogi',name,'戦型・代表手順',moves,desc,S,alias)
O='https://www.ultraboardgames.com/othello/opening-moves.php'
for name,moves,alias in [('斜め取り','f5 f6','Diagonal'),('縦取り','f5 d6','Perpendicular'),('並行取り','f5 f4','Parallel 鼠'),('虎定石','f5 d6 c3 d3 c4','Tiger'),('兎定石','f5 d6 c5 f4 e3','Rabbit'),('バッファロー','f5 f6 e6 d6 c3','Buffalo 牛'),('ローズ','f5 d6 c5 f4 e3 c6 d3 f6 e6 d7','Rose'),('田中バッファロー（Tanida Buffalo）','f5 f6 e6 d6 c3 f4 c6 d3 e3 d2','Tanida Buffalo'),('虎定石・メインライン','f5 d6 c3 d3 c4 f4 c5 b4 b5 c6 f3 e6 e3 g6 f6 g5 d7 g3','Mainline Tiger')]:
 if name.startswith('田中'): name='Tanida Buffalo'
 add('othello',name,'名前付きオープニング',moves,'代表手順。回転・反転で同じ形になる場合があります。',O,alias)
R='https://renjusha.net/wp-content/uploads/2022/10/a2_uchikata.pdf#page=7'
for typ,names,coords,second in [('D','寒星 渓月 疎星 花月 残月 雨月 金星 松月 丘月 新月 瑞星 山月 遊星',[(0,-2),(1,-2),(2,-2),(1,-1),(2,-1),(1,0),(2,0),(0,1),(1,1),(2,1),(0,2),(1,2),(2,2)],(0,-1)),('I','長星 峡月 恒星 水月 流星 雲月 浦月 嵐月 銀月 明星 斜月 名月 彗星',[(2,-2),(2,-1),(2,0),(2,1),(2,2),(1,0),(1,1),(1,2),(0,1),(0,2),(-1,1),(-1,2),(-2,2)],(1,-1))]:
 def c(p):return chr(104+p[0])+str(8-p[1])
 for i,(name,coord) in enumerate(zip(names.split(),coords),1):add('gomoku',name,('直接' if typ=='D' else '間接')+f'{i}号',f'h8 {c(second)} {c(coord)}','連珠の基本珠型。最初の3手を示す。',R,f'{typ}{i} {i}{typ}')
C='https://github.com/lichess-org/chess-openings'
for name,code,moves,alias in [('イタリアン・ゲーム','C50','e2e4 e7e5 g1f3 b8c6 f1c4','Italian Game'),('ルイ・ロペス','C60','e2e4 e7e5 g1f3 b8c6 f1b5','Ruy Lopez Spanish'),('シシリアン・ディフェンス','B20','e2e4 c7c5','Sicilian Defense'),('フレンチ・ディフェンス','C00','e2e4 e7e6','French Defense'),('カロ・カン・ディフェンス','B10','e2e4 c7c6','Caro-Kann'),('スカンジナビアン','B01','e2e4 d7d5','Scandinavian'),('クイーンズ・ギャンビット','D06','d2d4 d7d5 c2c4','Queen’s Gambit'),('クイーンズ・ギャンビット・ディクラインド','D30','d2d4 d7d5 c2c4 e7e6','Queen’s Gambit Declined'),('キングズ・インディアン','E60','d2d4 g8f6 c2c4 g7g6','King’s Indian Defense'),('ニムゾ・インディアン','E20','d2d4 g8f6 c2c4 e7e6 b1c3 f8b4','Nimzo Indian'),('イングリッシュ・オープニング','A10','c2c4','English Opening'),('スコッチ・ゲーム','C45','e2e4 e7e5 g1f3 b8c6 d2d4','Scotch Game'),('キングズ・ギャンビット','C30','e2e4 e7e5 f2f4','King’s Gambit'),('ロンドン・システム','D02','d2d4 d7d5 g1f3 g8f6 c1f4','London System'),('ピルツ・ディフェンス','B07','e2e4 d7d6 d2d4 g8f6 b1c3','Pirc Defense')]:add('chess',name,code,moves,'名前の付くオープニングの代表的な入口。',C,alias+' '+code)
# Editorial priority, not a measured frequency or engine rating. Stable IDs are preserved.
DRAW_SOURCE='https://othlog.hasera.net/jouseki/'
for name,seq,alias in [
 ('パブリックドロー','f5d6c3d3c4f4c5b3c2b4e3e6c6f6a5a4b5a6d7c7e7','Public Draw FJT'),
 ('F.A.T.Draw','f5d6c3d3c4f4f6f3e6e7d7g6f8f7g5h6h4g4h3h5h7','FAT Draw コンポス')]:
 add('othello',name,'暗記必須・ドロー系',' '.join(seq[i:i+2] for i in range(0,len(seq),2)), 'ドロー系の名前付き代表手順。21手目までを収録し、終局までの完全な暗記手順ではありません。',DRAW_SOURCE,alias)
# Source BOOK draw candidates, not engine-certified minimax results.
DRAW_FULL_SOURCE='https://ameblo.jp/thousandays/entry-12591997048.html'
FULL={
 'パブリックドロー':'F5d6C3d3C4f4C5b3C2b4E3e6C6f6A5a4B5a6D7c7E7e8B6d8G3f7G5d1C1b1G6d2A2a7G8f3F2h4B8h5B2g4E1f1E2h3G2c8H2a8H6a1A3g7H7h1G1h8F8B7',
 'F.A.T.Draw':'F5d6C3d3C4f4F6f3E6e7D7g6F8f7G5h6H4g4H3h5H7c5B4e8D8b5E3d2F2e2G3c8B8c6A5b3G8g2C2d1A2b6C7a4A3a7G1f1A6a1E1h1B2b7A8g7H8b1C1H2',
}
for e in D:
 if e['name'] in FULL and e['game']=='othello':
  seq=FULL[e['name']].lower(); full=[seq[i:i+2] for i in range(0,len(seq),2)]
  assert full[:len(e['moves'])]==e['moves']
  e.update(moves=full,draw=True,drawStatus='terminal-example',openingLength=21,continuationSource=DRAW_FULL_SOURCE,description='終局まで再生できるドローの実例。32対32の結果を検証済み。全着手の最善性や相手の全変化に対する引き分け保証は未検証。')
# Format: group, individual branch name, coordinate sequence.
DRAW_LINES="""
コンポス|スリポス|f5d6c3d3c4f4f6f3e6e7d7g6f8f7g5h6h4e8
コンポス|ジャンポス|f5d6c3d3c4f4f6f3e6e7d7g6f8c5
コンポス|コンポス（b4）|f5d6c3d3c4f4f6f3e6e7d7c5b6b4
コンポス|コンポス（d8）|f5d6c3d3c4f4f6f3e6e7d7c5b6d8
コンポス|コンポス（g6）|f5d6c3d3c4f4f6f3e6e7d7c5c6g6
ノーカン|ボンド（b6）|f5d6c3d3c4f4f6g5e6d7e3c5f3e7b6
ノーカン|ボンド（h5）|f5d6c3d3c4f4f6g5e6d7e3c5f3e7h5
FJT|幣（ぬさ）|f5d6c3d3c4f4c5b3c2b4e3e6c6f6a5a4b5a6d7d8
FJT|ハネFJT|f5d6c3d3c4f4c5b3c2b4e3e6c6g4
FJT|みこし直前分岐|f5d6c3d3c4f4c5b3c2b4e3e2
酉|酉フック|f5d6c3d3c4f4c5b3c2e3d2c6b4a3
酉|酉ストレート|f5d6c3d3c4f4c5b3c2e3d2c6b4a4
金魚|b6金魚|f5d6c3d3c4f4c5b3c2e6c6b4b5d2e3a6c1b6
金魚|d7金魚|f5d6c3d3c4f4c5b3c2e6c6b4b5d2e3a6c1d7
金魚|f3金魚|f5d6c3d3c4f4c5b3c2e6c6b4b5d2e3a6c1f3
金魚|g4金魚|f5d6c3d3c4f4c5b3c2e6c6b4b5d2e3a6c1g4
NoCat|燕|f5d6c4g5c6
NoCat|ラッコ|f5d6c4g5f6
牛 / Rose-v-Toth|スーパーマン|f5f6e6f4e3c5c4d6c6b3d7d3f3d2
牛 / Rose-v-Toth|カヌー（b5）|f5f6e6f4e3c5c4d6b5
牛 / Rose-v-Toth|カヌー（b6）|f5f6e6f4e3c5c4d6b6
牛 / とかげ|戦車|f5f6e6f4e3c5c6d6e7
牛 / とかげ|とかげ（d3）|f5f6e6f4e3c5c6d3
牛 / りんご|りんご（c4）|f5f6e6f4e3d6c4
牛 / りんご|りんご（c6）|f5f6e6f4e3d6c6
牛 / りんご|りんご（g4）|f5f6e6f4e3d6g4
闘牛 / 裏こうもり|裏こうもり（f3）|f5f6e6f4g5e7e3f3
闘牛 / 裏こうもり|裏こうもり（g6）|f5f6e6f4g5e7e3g6
闘牛 / 野いちご|ジェリー|f5f6e6f4g5e7f7d6f3g6d8h5e3
闘牛 / 飛び出し|飛び出し村上流（e3）|f5f6e6f4g5e7f7h5e3
闘牛 / 飛び出し|飛び出し村上流（g4）|f5f6e6f4g5e7f7h5g4
"""
for row in DRAW_LINES.strip().splitlines():
 group,name,seq=row.split('|'); moves=[seq[i:i+2] for i in range(0,len(seq),2)]
 add('othello',name,'ドロー候補 / '+group,' '.join(moves),'BOOKで互角と分類された序盤手順。終局手順と独立したAI検証は未確認。',DRAW_SOURCE,group+' 引き分け draw')
 D[-1].update(draw=True,drawStatus='book-prefix',openingLength=len(moves))
assert sum(bool(e.get('draw')) for e in D)==33
A={
 'go':{'星','小目','三々','星への三々入り','星への小ゲイマガカリ'},
 'shogi':{'四間飛車','三間飛車','先手中飛車','ゴキゲン中飛車','角換わり','相掛かり','矢倉'},
 'othello':{'斜め取り','縦取り','虎定石','兎定石','ローズ','バッファロー'},
 'gomoku':{'花月','浦月'},
 'chess':{'イタリアン・ゲーム','ルイ・ロペス','シシリアン・ディフェンス','フレンチ・ディフェンス','カロ・カン・ディフェンス','クイーンズ・ギャンビット','クイーンズ・ギャンビット・ディクラインド','キングズ・インディアン','ニムゾ・インディアン','ロンドン・システム','イングリッシュ・オープニング'},
}
# Keep rare lines for defense/research unless reliable evidence justifies deletion.
C={'並行取り','キングズ・ギャンビット'}
# Set a reason only when obsolescence and lack of defensive value have been verified.
EXCLUDED={}
for e in D:
 name=e['name']; rank='B'; reason='追加学習用の基本・派生手順。実戦頻度は未集計。'
 if name in ('パブリックドロー','F.A.T.Draw'):
  rank='S'; reason='ドロー系の暗記候補として優先指定。出典に名前と手順あり。'
 elif e.get('draw'):
  if name in {'スリポス','ジャンポス','幣（ぬさ）','ハネFJT','みこし直前分岐'}:
   rank='A'; reason='Sランクの系統に直接関連する分岐として暫定優先。採用率は未集計。'
  else:
   rank='B'; reason='BOOKで互角と分類された候補。最善性・実戦頻度は未検証。'
 elif name in A[e['game']]:
  rank='A'; reason='基礎・主要戦型として優先する暫定分類。実戦頻度は未集計。'
 elif name in C:
  rank='C'; reason='通常の学習リストから外し、研究・対策用として残す暫定分類。'
 elif e['game']=='gomoku':
  reason='26基本珠型の体系学習用。採用率による優劣は未集計。'
 e.update(priority=rank,priorityReason=reason,priorityEvidence='curated',usageRate=None,engineEvaluation=None,excludedReason=EXCLUDED.get(e['id']))
Path(__file__).with_name('data.js').write_text('window.OPENINGS = '+json.dumps(D,ensure_ascii=False,indent=2)+';\n',encoding='utf8')
print(len(D),{g:sum(x['game']==g for x in D) for g in set(x['game'] for x in D)})
