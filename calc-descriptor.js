'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "hk-severance-pay",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "C",
    "D",
    "E"
  ],
  "crossPeriodPolicy": "splitByPeriod",
  "LAW_META": {
    "region": "HK",
    "jurisdiction": "HK-SAR",
    "taxYear": 2026,
    "effectiveFrom": "2025-05-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2026-12-31",
    "authority": "Hong Kong Labour Department",
    "officialUrl": "https://www.labour.gov.hk/tc/labour/avgMonthSalaryCalculator.htm",
    "checkedAt": "2026-12-30",
    "timeZone": "Asia/Hong_Kong",
    "sources": [
      "Employment Ordinance (Cap. 57) & Employment (Amendment) Ordinance 2007 (713 12-month ADW/AMW formula)",
      "Employment and Retirement Schemes Legislation (Offsetting Arrangement) (Amendment) Ordinance 2022 (effective 1 May 2025, s.31G HK$22,500 * 2/3 & HK$390,000 cap)"
    ],
    "exclusions": [
      "Amounts shown before employer mandatory MPF offsetting on pre-1 May 2025 portion"
    ],
    "assumptions": [
      "Monthly-rated continuous contract employee; each payable item rounded half-up to HKD cents then summed"
    ]
  },
  "ruleSets": [
    {
      "id": "hk-eo713-2025-2026",
      "from": "2025-05-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "hk2026"
    }
  ],
  "format": {
    "currency": "HKD",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "periodMode",
      "type": "enum",
      "options": [
        "365",
        "366",
        "custom"
      ],
      "default": "365",
      "privacy": "public",
      "required": true
    },
    {
      "id": "periodDays",
      "type": "integer",
      "min": "1",
      "max": "366",
      "default": "180",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "baseMonthly",
      "type": "integer",
      "min": "0",
      "max": "2000000",
      "default": "22000",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "variablePay",
      "type": "integer",
      "min": "0",
      "max": "20000000",
      "default": "36000",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "customTotalWages",
      "type": "integer",
      "min": "0",
      "max": "20000000",
      "default": "150000",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "disregardedDays",
      "type": "integer",
      "min": "0",
      "max": "366",
      "default": "0",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "disregardedPay",
      "type": "integer",
      "min": "0",
      "max": "20000000",
      "default": "0",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "noticeMode",
      "type": "enum",
      "options": [
        "receive",
        "none",
        "pay"
      ],
      "default": "receive",
      "privacy": "public",
      "required": true
    },
    {
      "id": "noticeUnit",
      "type": "enum",
      "options": [
        "months",
        "days"
      ],
      "default": "months",
      "privacy": "public",
      "required": true
    },
    {
      "id": "noticeLength",
      "type": "decimal",
      "scale": 1,
      "min": "0",
      "max": "3650",
      "default": "1",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "alDays",
      "type": "decimal",
      "scale": 1,
      "min": "0",
      "max": "1200",
      "default": "5",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "includeSeverance",
      "type": "boolean",
      "default": false,
      "privacy": "public",
      "required": true
    },
    {
      "id": "serviceYears",
      "type": "decimal",
      "scale": 1,
      "min": "0",
      "max": "600",
      "default": "3",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "preTransitionYears",
      "type": "decimal",
      "scale": 1,
      "min": "0",
      "max": "600",
      "default": "0",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "preMonthly",
      "type": "integer",
      "min": "0",
      "max": "2000000",
      "default": "0",
      "emptyValue": "0",
      "allowGrouping": false,
      "privacy": "private",
      "required": false
    }
  ],
  "params": {
    "hk2026": {
      "maxMonthlyHkd": "2000000",
      "maxAnnualHkd": "20000000",
      "maxPeriodDays": "366",
      "maxNoticeDaysTenths": "3650",
      "maxNoticeMonthsTenths": "120",
      "maxAlTenths": "1200",
      "maxServiceTenths": "600",
      "minSpServiceTenths": "20",
      "spMonthlyCapHkd": "22500",
      "spTotalCapCents": "39000000",
      "spRateDenomTenths": "15",
      "proRataWarnDays": "92"
    }
  },
  "nodes": [
    {
      "id": "isModeCustom",
      "op": "logic.eq",
      "args": [
        "$in.periodMode",
        {
          "literal": "custom"
        }
      ]
    },
    {
      "id": "isMode366",
      "op": "logic.eq",
      "args": [
        "$in.periodMode",
        {
          "literal": "366"
        }
      ]
    },
    {
      "id": "refYearDays",
      "op": "logic.if",
      "args": [
        "$n.isMode366",
        {
          "int": "366"
        },
        {
          "int": "365"
        }
      ]
    },
    {
      "id": "checkedCustomDays",
      "op": "round.clamp",
      "args": [
        "$in.periodDays"
      ],
      "hardMin": {
        "int": "1"
      },
      "hardMax": "$p.maxPeriodDays",
      "errorField": "periodDays"
    },
    {
      "id": "activePeriodDays",
      "op": "logic.if",
      "args": [
        "$n.isModeCustom",
        "$n.checkedCustomDays",
        "$n.refYearDays"
      ]
    },
    {
      "id": "checkedBaseMonthly",
      "op": "round.clamp",
      "args": [
        "$in.baseMonthly"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxMonthlyHkd",
      "errorField": "baseMonthly"
    },
    {
      "id": "checkedVariablePay",
      "op": "round.clamp",
      "args": [
        "$in.variablePay"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxAnnualHkd",
      "errorField": "variablePay"
    },
    {
      "id": "checkedCustomWages",
      "op": "round.clamp",
      "args": [
        "$in.customTotalWages"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxAnnualHkd",
      "errorField": "customTotalWages"
    },
    {
      "id": "baseAnnual",
      "op": "math.mul",
      "args": [
        "$n.checkedBaseMonthly",
        {
          "int": "12"
        }
      ]
    },
    {
      "id": "stdGrossWages",
      "op": "math.add",
      "args": [
        "$n.baseAnnual",
        "$n.checkedVariablePay"
      ]
    },
    {
      "id": "grossWages",
      "op": "logic.if",
      "args": [
        "$n.isModeCustom",
        "$n.checkedCustomWages",
        "$n.stdGrossWages"
      ]
    },
    {
      "id": "maxDisregardedDays",
      "op": "math.sub",
      "args": [
        "$n.activePeriodDays",
        {
          "int": "1"
        }
      ]
    },
    {
      "id": "checkedDisregardedDays",
      "op": "round.clamp",
      "args": [
        "$in.disregardedDays"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$n.maxDisregardedDays",
      "errorField": "disregardedDays"
    },
    {
      "id": "netDays",
      "op": "math.sub",
      "args": [
        "$n.activePeriodDays",
        "$n.checkedDisregardedDays"
      ]
    },
    {
      "id": "hasDisregardedDays",
      "op": "logic.gt",
      "args": [
        "$n.checkedDisregardedDays",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "maxDisregardedPay",
      "op": "logic.if",
      "args": [
        "$n.hasDisregardedDays",
        "$n.grossWages",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "checkedDisregardedPay",
      "op": "round.clamp",
      "args": [
        "$in.disregardedPay"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$n.maxDisregardedPay",
      "errorField": "disregardedPay"
    },
    {
      "id": "netWages",
      "op": "math.sub",
      "args": [
        "$n.grossWages",
        "$n.checkedDisregardedPay"
      ]
    },
    {
      "id": "isNoticeNone",
      "op": "logic.eq",
      "args": [
        "$in.noticeMode",
        {
          "literal": "none"
        }
      ]
    },
    {
      "id": "isNoticePay",
      "op": "logic.eq",
      "args": [
        "$in.noticeMode",
        {
          "literal": "pay"
        }
      ]
    },
    {
      "id": "isNoticeDays",
      "op": "logic.eq",
      "args": [
        "$in.noticeUnit",
        {
          "literal": "days"
        }
      ]
    },
    {
      "id": "rawNoticeTenths",
      "op": "logic.if",
      "args": [
        "$n.isNoticeNone",
        {
          "int": "0"
        },
        "$in.noticeLength"
      ]
    },
    {
      "id": "noticeDaysTrunc",
      "op": "math.divRound",
      "args": [
        "$n.rawNoticeTenths",
        {
          "int": "10"
        }
      ],
      "rounding": "TRUNC"
    },
    {
      "id": "noticeDaysTimes10",
      "op": "math.mul",
      "args": [
        "$n.noticeDaysTrunc",
        {
          "int": "10"
        }
      ]
    },
    {
      "id": "isWholeNoticeDays",
      "op": "logic.eq",
      "args": [
        "$n.noticeDaysTimes10",
        "$n.rawNoticeTenths"
      ]
    },
    {
      "id": "noticeDaysMaxGuard",
      "op": "logic.if",
      "args": [
        "$n.isWholeNoticeDays",
        "$p.maxNoticeDaysTenths",
        {
          "int": "-1"
        }
      ]
    },
    {
      "id": "activeNoticeMaxTenths",
      "op": "logic.if",
      "args": [
        "$n.isNoticeDays",
        "$n.noticeDaysMaxGuard",
        "$p.maxNoticeMonthsTenths"
      ]
    },
    {
      "id": "checkedNoticeTenths",
      "op": "round.clamp",
      "args": [
        "$n.rawNoticeTenths"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$n.activeNoticeMaxTenths",
      "errorField": "noticeLength"
    },
    {
      "id": "checkedAlTenths",
      "op": "round.clamp",
      "args": [
        "$in.alDays"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxAlTenths",
      "errorField": "alDays"
    },
    {
      "id": "adwCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.netWages",
        {
          "int": "100"
        },
        "$n.netDays"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "monthlyNumerator",
      "op": "math.mul",
      "args": [
        "$n.netWages",
        "$n.refYearDays"
      ]
    },
    {
      "id": "monthlyDenominator",
      "op": "math.mul",
      "args": [
        "$n.netDays",
        {
          "int": "12"
        }
      ]
    },
    {
      "id": "amwCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.monthlyNumerator",
        {
          "int": "100"
        },
        "$n.monthlyDenominator"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "noticeTenthsTimes100",
      "op": "math.mul",
      "args": [
        "$n.checkedNoticeTenths",
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "pilnMonthsDen",
      "op": "math.mul",
      "args": [
        "$n.monthlyDenominator",
        {
          "int": "10"
        }
      ]
    },
    {
      "id": "pilnMonthsCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.monthlyNumerator",
        "$n.noticeTenthsTimes100",
        "$n.pilnMonthsDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "pilnDaysWhole",
      "op": "math.divRound",
      "args": [
        "$n.checkedNoticeTenths",
        {
          "int": "10"
        }
      ],
      "rounding": "TRUNC"
    },
    {
      "id": "pilnDaysNum",
      "op": "math.mul",
      "args": [
        "$n.netWages",
        "$n.pilnDaysWhole"
      ]
    },
    {
      "id": "pilnDaysCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.pilnDaysNum",
        {
          "int": "100"
        },
        "$n.netDays"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "pilnUnsignedRaw",
      "op": "logic.if",
      "args": [
        "$n.isNoticeDays",
        "$n.pilnDaysCents",
        "$n.pilnMonthsCents"
      ]
    },
    {
      "id": "pilnMagnitudeCents",
      "op": "logic.if",
      "args": [
        "$n.isNoticeNone",
        {
          "int": "0"
        },
        "$n.pilnUnsignedRaw"
      ]
    },
    {
      "id": "negPilnCents",
      "op": "math.sub",
      "args": [
        {
          "int": "0"
        },
        "$n.pilnMagnitudeCents"
      ]
    },
    {
      "id": "pilnSignedCents",
      "op": "logic.if",
      "args": [
        "$n.isNoticePay",
        "$n.negPilnCents",
        "$n.pilnMagnitudeCents"
      ]
    },
    {
      "id": "alDen",
      "op": "math.mul",
      "args": [
        "$n.netDays",
        {
          "int": "10"
        }
      ]
    },
    {
      "id": "alNum",
      "op": "math.mul",
      "args": [
        "$n.netWages",
        "$n.checkedAlTenths"
      ]
    },
    {
      "id": "alPayoutCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.alNum",
        {
          "int": "100"
        },
        "$n.alDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "basePilnMonthsCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedBaseMonthly",
        "$n.noticeTenthsTimes100",
        {
          "int": "10"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "basePilnDaysNum",
      "op": "math.mul",
      "args": [
        "$n.baseAnnual",
        "$n.pilnDaysWhole"
      ]
    },
    {
      "id": "basePilnDaysCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.basePilnDaysNum",
        {
          "int": "100"
        },
        "$n.activePeriodDays"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "basePilnUnsigned",
      "op": "logic.if",
      "args": [
        "$n.isNoticeDays",
        "$n.basePilnDaysCents",
        "$n.basePilnMonthsCents"
      ]
    },
    {
      "id": "basePilnActive",
      "op": "logic.if",
      "args": [
        "$n.isNoticeNone",
        {
          "int": "0"
        },
        "$n.basePilnUnsigned"
      ]
    },
    {
      "id": "negBasePiln",
      "op": "math.sub",
      "args": [
        {
          "int": "0"
        },
        "$n.basePilnActive"
      ]
    },
    {
      "id": "basePilnSigned",
      "op": "logic.if",
      "args": [
        "$n.isNoticePay",
        "$n.negBasePiln",
        "$n.basePilnActive"
      ]
    },
    {
      "id": "baseAlDen",
      "op": "math.mul",
      "args": [
        "$n.activePeriodDays",
        {
          "int": "10"
        }
      ]
    },
    {
      "id": "baseAlNum",
      "op": "math.mul",
      "args": [
        "$n.baseAnnual",
        "$n.checkedAlTenths"
      ]
    },
    {
      "id": "baseAlCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.baseAlNum",
        {
          "int": "100"
        },
        "$n.baseAlDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "baselineCents",
      "op": "math.add",
      "args": [
        "$n.basePilnSigned",
        "$n.baseAlCents"
      ]
    },
    {
      "id": "pilnPlusAlCents",
      "op": "math.add",
      "args": [
        "$n.pilnSignedCents",
        "$n.alPayoutCents"
      ]
    },
    {
      "id": "rawUpliftCents",
      "op": "math.sub",
      "args": [
        "$n.pilnPlusAlCents",
        "$n.baselineCents"
      ]
    },
    {
      "id": "sevenThirteenUpliftCents",
      "op": "logic.if",
      "args": [
        "$n.isModeCustom",
        {
          "int": "0"
        },
        "$n.rawUpliftCents"
      ]
    },
    {
      "id": "rawServiceTenths",
      "op": "logic.if",
      "args": [
        "$in.includeSeverance",
        "$in.serviceYears",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "checkedServiceTenths",
      "op": "round.clamp",
      "args": [
        "$n.rawServiceTenths"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxServiceTenths",
      "errorField": "serviceYears"
    },
    {
      "id": "rawPreTenths",
      "op": "logic.if",
      "args": [
        "$in.includeSeverance",
        "$in.preTransitionYears",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "checkedPreTenths",
      "op": "round.clamp",
      "args": [
        "$n.rawPreTenths"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$n.checkedServiceTenths",
      "errorField": "preTransitionYears"
    },
    {
      "id": "meetsTwoYearSp",
      "op": "logic.gte",
      "args": [
        "$n.checkedServiceTenths",
        "$p.minSpServiceTenths"
      ]
    },
    {
      "id": "spEligible",
      "op": "logic.and",
      "args": [
        "$in.includeSeverance",
        "$n.meetsTwoYearSp"
      ]
    },
    {
      "id": "hasPreTransitionService",
      "op": "logic.gt",
      "args": [
        "$n.checkedPreTenths",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "needsPreMonthly",
      "op": "logic.and",
      "args": [
        "$n.spEligible",
        "$n.hasPreTransitionService"
      ]
    },
    {
      "id": "minPreMonthlyRequired",
      "op": "logic.if",
      "args": [
        "$n.needsPreMonthly",
        {
          "int": "1"
        },
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "rawPreMonthlyForCheck",
      "op": "logic.if",
      "args": [
        "$n.needsPreMonthly",
        "$in.preMonthly",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "checkedPreMonthly",
      "op": "round.clamp",
      "args": [
        "$n.rawPreMonthlyForCheck"
      ],
      "hardMin": "$n.minPreMonthlyRequired",
      "hardMax": "$p.maxMonthlyHkd",
      "errorField": "preMonthly"
    },
    {
      "id": "cappedPreWage",
      "op": "math.min",
      "args": [
        "$n.checkedPreMonthly",
        "$p.spMonthlyCapHkd"
      ]
    },
    {
      "id": "preSpNum",
      "op": "math.mul",
      "args": [
        "$n.cappedPreWage",
        "$n.checkedPreTenths"
      ]
    },
    {
      "id": "preSpUncappedCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.preSpNum",
        {
          "int": "100"
        },
        "$p.spRateDenomTenths"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "preSpCappedCents",
      "op": "math.min",
      "args": [
        "$p.spTotalCapCents",
        "$n.preSpUncappedCents"
      ]
    },
    {
      "id": "spPreTransitionCents",
      "op": "logic.if",
      "args": [
        "$n.needsPreMonthly",
        "$n.preSpCappedCents",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "postServiceTenths",
      "op": "math.sub",
      "args": [
        "$n.checkedServiceTenths",
        "$n.checkedPreTenths"
      ]
    },
    {
      "id": "spMonthlyCapScaled",
      "op": "math.mul",
      "args": [
        "$p.spMonthlyCapHkd",
        "$n.monthlyDenominator"
      ]
    },
    {
      "id": "spPostWageScaled",
      "op": "math.min",
      "args": [
        "$n.monthlyNumerator",
        "$n.spMonthlyCapScaled"
      ]
    },
    {
      "id": "spMonthlyUsedRawCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.spPostWageScaled",
        {
          "int": "100"
        },
        "$n.monthlyDenominator"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "spMonthlyUsedCents",
      "op": "logic.if",
      "args": [
        "$n.spEligible",
        "$n.spMonthlyUsedRawCents",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "postSpDen",
      "op": "math.mul",
      "args": [
        "$p.spRateDenomTenths",
        "$n.monthlyDenominator"
      ]
    },
    {
      "id": "postSpNum",
      "op": "math.mul",
      "args": [
        "$n.spPostWageScaled",
        "$n.postServiceTenths"
      ]
    },
    {
      "id": "postSpUncappedCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.postSpNum",
        {
          "int": "100"
        },
        "$n.postSpDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "remainingSpCapCents",
      "op": "math.sub",
      "args": [
        "$p.spTotalCapCents",
        "$n.spPreTransitionCents"
      ]
    },
    {
      "id": "postSpCappedCents",
      "op": "math.min",
      "args": [
        "$n.remainingSpCapCents",
        "$n.postSpUncappedCents"
      ]
    },
    {
      "id": "spPostTransitionCents",
      "op": "logic.if",
      "args": [
        "$n.spEligible",
        "$n.postSpCappedCents",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "spTotalCents",
      "op": "math.add",
      "args": [
        "$n.spPreTransitionCents",
        "$n.spPostTransitionCents"
      ]
    },
    {
      "id": "totalPayoutCents",
      "op": "math.add",
      "args": [
        "$n.pilnPlusAlCents",
        "$n.spTotalCents"
      ]
    },
    {
      "id": "isShortCustomPeriod",
      "op": "logic.lte",
      "args": [
        "$n.activePeriodDays",
        "$p.proRataWarnDays"
      ]
    },
    {
      "id": "proRataAlWarning",
      "op": "logic.and",
      "args": [
        "$n.isModeCustom",
        "$n.isShortCustomPeriod"
      ]
    }
  ],
  "outputs": [
    {
      "id": "grossWagesHkd",
      "ref": "$n.grossWages",
      "type": "integer",
      "unit": "HKD"
    },
    {
      "id": "netWagesHkd",
      "ref": "$n.netWages",
      "type": "integer",
      "unit": "HKD"
    },
    {
      "id": "netDays",
      "ref": "$n.netDays",
      "type": "integer",
      "unit": "days"
    },
    {
      "id": "adwCents",
      "ref": "$n.adwCents",
      "type": "money"
    },
    {
      "id": "amwCents",
      "ref": "$n.amwCents",
      "type": "money"
    },
    {
      "id": "pilnMagnitudeCents",
      "ref": "$n.pilnMagnitudeCents",
      "type": "money"
    },
    {
      "id": "pilnSignedCents",
      "ref": "$n.pilnSignedCents",
      "type": "money"
    },
    {
      "id": "alPayoutCents",
      "ref": "$n.alPayoutCents",
      "type": "money"
    },
    {
      "id": "sevenThirteenUpliftCents",
      "ref": "$n.sevenThirteenUpliftCents",
      "type": "money"
    },
    {
      "id": "proRataAlWarning",
      "ref": "$n.proRataAlWarning",
      "type": "boolean"
    },
    {
      "id": "spEligible",
      "ref": "$n.spEligible",
      "type": "boolean"
    },
    {
      "id": "spMonthlyUsedCents",
      "ref": "$n.spMonthlyUsedCents",
      "type": "money"
    },
    {
      "id": "spPreTransitionCents",
      "ref": "$n.spPreTransitionCents",
      "type": "money"
    },
    {
      "id": "spPostTransitionCents",
      "ref": "$n.spPostTransitionCents",
      "type": "money"
    },
    {
      "id": "spTotalCents",
      "ref": "$n.spTotalCents",
      "type": "money"
    },
    {
      "id": "totalPayoutCents",
      "ref": "$n.totalPayoutCents",
      "type": "money"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "kpi",
        "refs": [
          "totalPayoutCents",
          "adwCents",
          "pilnSignedCents",
          "alPayoutCents"
        ]
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "result",
      "input",
      "detail"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "HK-713-STD-365D-1M-5D-UPLIFT",
      "HK-713-DISREGARDED-30D-10K",
      "HK-713-LEAP-366D-PAY-7D-PILN",
      "HK-713-CUSTOM-60D-PRORATA-WARN",
      "HK-713-SP-22500-CAP-MAY2025-SPLIT",
      "HK-713-SP-390K-TOTAL-CAP-PRE-PRIORITY"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "effectiveDenominator",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
