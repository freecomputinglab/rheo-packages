import json,sys
r=json.load(open(sys.argv[1]));print(r.get('error') or '',r['env']['screens'],r['env']['vh'],r['env']['opts'])
for s in r['steps']:print(s['y'],s['active'],'off',s['off'],'foc',s['focal'],'st',s['scrollTop'],'/',s['maxStack'],'jump',s['maxFrameJump'],'T',s['stuckTop'],'B',s['stuckBot'],'V',s['violations'])
print(json.dumps(r['pause']));print(r['manual'])
