cd /home/claude
for a in "bath 56 2048" "furn 56 2048" "bed 72 2048" "extf 56 1024" "ext 32 2048"; do set -- $a; [ -f build/lm_$1.npz ] || python3 bake4.py -- $1 $2 $3 2>&1 | grep -E " s$|Error"; done; echo ALLDONE
