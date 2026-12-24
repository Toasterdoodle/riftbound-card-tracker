import json,subprocess,concurrent.futures
cards=json.load(open('cards.json'))
def cache(n):
 i=next(i for i in cards if i['code'].startswith(n+'-'))
 path='art/'+i['id']
 subprocess.run(['curl','-fsSL','--retry','2',i['img'],'-o','/tmp/'+i['id']],check=True)
 subprocess.run(['sips','-Z','700','-s','format','jpeg','/tmp/'+i['id'],'--out',path+'.jpg'],stdout=subprocess.DEVNULL)
with concurrent.futures.ThreadPoolExecutor(5) as p:list(p.map(cache,'ogn-066 ogn-076 ogn-030 ogs-006 ogn-164 ogn-243 ogn-193 ogn-078 ogn-197 ogn-041 ogn-119 ogn-205 ogn-202 ogs-014 ogn-240 ogn-027 ogn-162 ogn-151 ogn-121 ogn-158'.split()))
