#!/bin/bash
# Full regression. Run from repo root: bash dev/run_tests.sh   (exit code 0 = all passed)
cd "$(dirname "$0")/.." || exit 1
python3 dev/build.py || exit 1
fail=0
node --check Code.gs 2>/dev/null || { cp Code.gs /tmp/_c.js && node --check /tmp/_c.js || { echo "Code.gs syntax FAIL"; fail=1; }; }
for h in harness h3 h4 h5 h6 h7; do node dev/gas/$h.js Code.gs >/tmp/_g.out 2>&1 || { echo "gas $h FAIL"; tail -3 /tmp/_g.out; fail=1; }; done
cd dev/tests
for t in dbg2 t47 t48 t49 t50 t15 t23 t26 t27 t28 t29 t30 t31 t32 t33 t34 t35 t36 t37 t38 t39 t41 t42 t43 t46 t51 t52 t53 t54 t55 t56 t57 t58 t59 t60 t40; do
  out=$(timeout 600 python3 $t.py 2>&1); last=$(echo "$out" | tail -1)
  if [ "$t" != "dbg2" ] && [ "$last" != "[]" ]; then out=$(timeout 600 python3 $t.py 2>&1); last=$(echo "$out" | tail -1); fi
  if [ "$t" = "dbg2" ]; then echo "$out" | grep -q "True \[\]" && echo "ok  $t" || { echo "FAIL $t"; echo "$out" | tail -5; fail=1; }; continue; fi
  if [ "$last" = "[]" ]; then echo "ok  $t"; else echo "FAIL $t"; echo "$out" | grep -v "^  " | tail -6; fail=1; fi
done
[ $fail = 0 ] && echo "ALL PASSED" || echo "SOME TESTS FAILED"
exit $fail
