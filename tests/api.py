"""Run against an isolated server with DEMO_CATALOG=1. Uses Python standard library."""
import json, os, uuid, urllib.request, urllib.error, urllib.parse, http.cookiejar

base=os.getenv('BASE_URL','http://127.0.0.1:8030')+'/api.php?'
password='MockPass42'
checks=0
def account():
    client=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    def request(op,status=200,**body):
        global checks
        read=op in ['movies','room','rooms','me']
        query=urllib.parse.urlencode(dict(op=op,**(body if read else {})))
        req=urllib.request.Request(base+query,None if read else json.dumps(body).encode(),{'Content-Type':'application/json'})
        try:
            response=client.open(req,timeout=20)
        except urllib.error.HTTPError as err:
            response=err
        result=json.load(response)
        assert response.status==status,(op,status,response.status,result)
        checks+=1
        return result
    return request
a,b=account(),account()
def email():return uuid.uuid4().hex+'@example.test'
a('rooms',401)
host=a('register',name='Sara',email=email(),password=password)
guest=b('register',name='Lina',email=email(),password=password)
code=a('create',title='Movie club')
r=dict(code=code,round=1)
b('join',422,code='xyz')
b('join',code=code)
b('open',403,**r)
a('translate',422,text='arbitrary')
films=a('movies')['films']
assert a('details',movie=films[0]['id'])['description']
assert a('translate',movie=films[0]['id'])['translated']!=films[0]['description']
for film in films:a('nominate',movie=film['id'],**r)
rows=a('room',code=code)['nominees']
x,y,z=[n['id'] for n in rows]
b('unnominate',403,nominee=x,**r)
a('open',minutes=2,**r)
a('close',409,**r)
a('vote',nominee=x,**r)
a('vote',nominee=y,**r)
b('vote',nominee=z,**r)
assert 'total' not in b('room',code=code)['nominees'][0]
a('close',**r)
assert not a('room',code=code)['winner']
a('runoff',**r)
a('vote',409,nominee=y,**r)
r['round']=2
a('vote',409,nominee=x,**r)
a('vote',nominee=y,**r)
b('vote',nominee=z,**r)
a('close',**r)
a('raffle',**r)
a('raffle',409,**r)
assert a('room',code=code)['winner']['id'] in [y,z]
a('new_round',**r)
assert len(a('room',code=code)['history'])==1
r['round']=3
a('transfer',member=guest['id'],**r)
a('delete_room',403,**r)
b('remove_member',member=host['id'],**r)
a('room',404,code=code)
assert a('join',403,code=code)['code']=='BLOCKED'
assert b('room',code=code)['blocked'][0]['id']==host['id']
b('allow_member',member=host['id'],**r)
a('join',code=code)
a('leave',**r)
a('join',code=code)
a('allow_member',403,member=guest['id'],**r)
b('delete_account',409,current=password)
b('delete_room',**r)
b('email',current=password,email=email())
b('password',current=password,password='Changed42')
b('delete_account',current='Changed42')
a('delete_account',current=password)
e=email()
for i in range(6):a('login',401 if i<5 else 429,email=e,password=password)
print(checks,'API checks passed')
