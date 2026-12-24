# crea G77_MartialArt.html: un solo file che funziona anche senza internet. by Simone Gamba
import sys,re,os,base64
q=os.path.dirname(os.path.abspath(__file__));m=os.path.join(q,'..','martial');s=open(os.path.join(m,'index.html'),encoding='utf-8').read()
def js(x):
    f=x.group(1).split('?')[0];p=os.path.normpath(os.path.join(m,f))
    if 'aggiorna' in f:return ''
    return '<script>\n'+open(p,encoding='utf-8').read().replace('</script','<\\/script')+'\n</script>'
s=re.sub(r'<script src="([^"]+)"></script>',js,s)
D=','.join('"%s":"data:%s;base64,%s"'%(f,'image/webp' if f.endswith('webp') else 'application/octet-stream',base64.b64encode(open(os.path.join(m,'corpi',f),'rb').read()).decode()) for f in sorted(os.listdir(os.path.join(m,'corpi'))))
i=s.index("<script>\n'use strict';");s=s[:i]+'<script>window.G77_FILE={'+D+'}</script>\n'+s[i:]
open(sys.argv[1],'w',encoding='utf-8').write(s);print(sys.argv[1],len(s)>>10,'KB')
