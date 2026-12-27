cd /home/claude/web
npx gltfpack -i ../build/villa.glb -o ../build/villa.opt.glb -cc -kn -km -kv -vpf -vtf -vn 10
npx gltfpack -i ../build/props.glb -o ../build/props.opt.glb -cc -kn -km -kv -vpf -vtf -vn 10 -si 0.5 -se 0.00018 -sv
ls -la ../build/*.opt.glb
