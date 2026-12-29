#!/bin/bash
# bk.sh 파일.py 인자... : Blender 로 굽고 오류만 보여 준다
"/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P "$@" 2>&1 | grep -iE "error|Traceback|line [0-9]+|!!|걸을" | head -20
