import os
p=open('page.html').read(); e=open('engine.js').read().replace('if(typeof module !== "undefined") module.exports = RK;','')
m=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','order-format','mebel-order.js')).read()
assert '</script' not in m.lower()
open('index.html','w').write(p.replace('/*ORDER*/',m).replace('/*ENGINE*/',e))
