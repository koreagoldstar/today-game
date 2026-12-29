#!/bin/bash
# 새 세 지역의 사냥터 12곳을 모두 굽는다 (한 곳씩 세 줄로 나란히)
one(){ for m in data props deep ground; do bash bk.sh field.py -- $1 $2 $m; done; python pack.py $1$2; date "+$1$2 끝 %T"; }
for z in ${@:-sky ice star}; do (for n in 1 2 3 4; do one $z $n; done) & done; wait
