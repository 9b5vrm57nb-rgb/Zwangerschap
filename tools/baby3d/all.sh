export OMP_NUM_THREADS=4
for w in 24 28 20 12 8 40 32 14 10 17 36 7 6 5; do
 [ -f out/klaar$w ] && continue
 python3 low.py $w && python3 bake.py $w 1024 20 > bake$w.log 2>&1 && python3 pack.py $w && touch out/klaar$w
done; echo KLAAR
