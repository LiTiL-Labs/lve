; One IP step with a fixed covenant. @ is the current index and # the next.
; kind: 0 title, 1 exclusive, 2 ordinary, 3 secured borrowing, 4 designation
; src: 0 borrower, 1 restricted non-guarantor
; dst: 0 guarantor, 1 restricted non-guarantor, 2 unrestricted
; n and g are origin-specific lots. q is units pledged or licensed. p is principal.
(assert (and (<= 0 kind@ 4) (<= 0 src@ 1) (<= 0 dst@ 2)
             (>= n@ 0) (>= g@ 0) (>= q@ 0) (>= p@ 0)))
(define-fun fromHome@ () Bool (and (= kind@ 0) (= src@ 0)))
(define-fun fromSub@ () Bool (and (= kind@ 0) (= src@ 1)))
(define-fun toG@ () Bool (= dst@ 0))
(define-fun toI@ () Bool (= dst@ 1))
(define-fun toU@ () Bool (= dst@ 2))
(define-fun ex@ () Bool (= kind@ 1))
(define-fun loan@ () Bool (= kind@ 3))
(define-fun convert@ () Bool (= kind@ 4))
(define-fun use@ () Int (+ useGuarantor@ useInside@ useOutside@))
(define-fun amt@ () Int (+ n@ g@))
(define-fun inside@ () Int (+ specific@ general@))
(assert (=> (not (= kind@ 0)) (and (= src@ 0) (= amt@ 0))))
(assert (=> (not loan@) (= p@ 0)))
(assert (=> (or (= kind@ 0) convert@) (= q@ 0)))
(assert (=> toG@ (not designated@)))
(assert (=> noUnrestricted (and (not toU@) (not convert@))))

; An allocation cannot consume both a direct and an inside basket twice.
(assert (=> fromHome@
  (and (> amt@ 0) (<= (+ amt@ use@) home@) (or toI@ (= n@ 0))
       (=> toU@ (and (not direct) (not defaulted)))
       (=> toI@ (not inside)))))
(assert (=> fromSub@
  (and toU@ (> amt@ 0) (not onward) inKind (not defaulted)
       (<= n@ specific@) (<= g@ general@)
       (<= (+ amt@ pledgedInside@) inside@))))
(assert (=> (or ex@ (= kind@ 2))
  (and licenseAllowed (> q@ 0) (<= (+ q@ use@) home@)
       (=> ex@ (or toG@ (not exclusive))))))
(assert (=> loan@
  (and (> p@ 0) (> q@ 0)
       (or (and toI@ (not retainInside) (<= (+ q@ pledgedInside@) inside@))
           (and toU@ (not retainOutside) (<= (+ q@ pledgedOutside@) outside@))))))
(assert (=> convert@
  (and toG@ (not defaulted)
       (or (not designation) (= (+ guarantor@ useGuarantor@) 0)))))

(assert (= home# (- home@ (ite fromHome@ amt@ 0))))
(assert (= guarantor# (ite convert@ 0 (+ guarantor@ (ite (and fromHome@ toG@) amt@ 0)))))
(assert (= specific# (+ specific@ (ite (and fromHome@ toI@) n@ 0) (ite fromSub@ (- n@) 0))))
(assert (= general# (+ general@ (ite (and fromHome@ toI@) g@ 0) (ite fromSub@ (- g@) 0))))
(assert (= outside# (+ outside@ (ite (and (= kind@ 0) toU@) amt@ 0) (ite convert@ guarantor@ 0))))
(assert (= useGuarantor# (ite convert@ 0 (+ useGuarantor@ (ite (and ex@ toG@) q@ 0)))))
(assert (= useInside# (+ useInside@ (ite (and ex@ toI@) q@ 0))))
(assert (= useOutside# (+ useOutside@ (ite (and ex@ toU@) q@ 0) (ite convert@ useGuarantor@ 0))))
(assert (= ordinary# (+ ordinary@ (ite (= kind@ 2) q@ 0))))
(assert (= pledgedInside# (+ pledgedInside@ (ite (and loan@ toI@) q@ 0))))
(assert (= pledgedOutside# (+ pledgedOutside@ (ite (and loan@ toU@) q@ 0))))
(assert (= debtInside# (+ debtInside@ (ite (and loan@ toI@) p@ 0))))
(assert (= debtOutside# (+ debtOutside@ (ite (and loan@ toU@) p@ 0))))
(assert (= leftS# (- leftS@ (ite (and fromHome@ toI@) n@ 0))))
(assert (= leftG# (- leftG@ (ite (and fromHome@ (not toG@)) g@ 0) (ite convert@ guarantor@ 0))))
(assert (= credit# (- credit@ p@)))
(assert (= designated# (or designated@ convert@)))
(assert (and (>= leftS# 0) (>= leftG# 0) (>= credit# 0)))
