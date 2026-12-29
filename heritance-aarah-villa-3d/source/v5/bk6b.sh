cd /home/claude
for a in "bed 72 2048" "furn 60 2048"; do set -- $a; python3 bake6.py -- $1 $2 $3 2>&1 | grep --line-buffered -E " s$|Error|faces|DONE|line "; python3 bake6.py -- $1 $2 $3 dusk 2>&1 | grep --line-buffered -E " s$|Error|faces|DONE|line "; done
python3 v4bake.py -- day 1.2 bar5,entry,entryS,snork 2>&1 | grep --line-buffered -E " s |Error|DONE|line "; python3 v4bake.py -- dusk 1.2 bar5,entry,entryS,snork 2>&1 | grep --line-buffered -E " s |Error|DONE|line "
echo BK6DONE
