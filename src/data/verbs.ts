/**
 * Verbs that say what a person did. An experience line that starts with one of them tells a story.
 *
 * Regular forms (tested, testing) are worked out for you. Irregular verbs need their past forms: "write/wrote/written".
 * A star means the last letter doubles: "ship*" gives "shipped". A ^ means that only British spelling doubles it.
 */
export const VERBS = `build/built/built, create, develop, design, write/wrote/written, code, program*, make/made/made, produce, craft, draft, compose, construct, assemble, engineer,
  prototype, found, establish, launch, introduce, start, pioneer, initiate, publish, release, ship*, deploy, deliver, implement, configure, install, integrate,
  set up/set up/set up, customise, customize, author, illustrate, sketch, draw/drew/drawn, film, edit, animate, record, compile, formulate, devise, invent, architect,
  fabricate, manufacture, machine, weld, cook, bake, model^, render, print, bring/brought/brought, put/put/put, add, open, paint, photograph, shoot/shot/shot, stitch, sew,
  wireframe, storyboard, containerise, containerize, dockerise, dockerize, embed*, summarise, summarize, finalise, finalize, synthesise, synthesize, originate, blog*,
  propose, frame, sculpt, mould, solder, narrate, stage, tailor, index, plot*, showcase, co-author, co-create, improve, cut/cut/cut, reduce, raise, increase,
  grow/grew/grown, simplify, streamline, optimise, optimize, refactor, redesign, rebuild/rebuilt/rebuilt, rewrite/rewrote/rewritten, upgrade, modernise, modernize, expand,
  extend, strengthen, double, halve, triple, save, lower, boost, enhance, refine, revise, update, restructure, reorganise, reorganize, fix, repair, resolve, solve, debug*,
  automate, eliminate, remove, replace, accelerate, shorten, lift, standardise, standardize, consolidate, migrate, convert, transform, speed up/sped up/sped up, tune,
  clean, renovate, revamp, retire, recover, restore, prevent, minimise, minimize, maximise, maximize, exceed, surpass, scale, secure, fine-tune, shift, move, turn,
  decrease, refresh, remodel^, stabilise, stabilize, reshape, reinforce, revitalise, rehabilitate, localise, localize, formalise, formalize, parallelise, trim*, change,
  widen, broaden, diversify, unify, adapt, adjust, amend, correct, rectify, tweak, patch, port, harden, encrypt, reformat*, rework, revive, tidy, unblock, tackle,
  lead/led/led, manage, run/ran/run, direct, head, supervise, oversee/oversaw/overseen, coordinate, co-ordinate, organise, organize, plan*, schedule, assign, delegate,
  hire, recruit, chair, own, drive/drove/driven, steer, govern, control*, lead, host, conduct, facilitate, mobilise, mobilize, spearhead, captain, represent, budget,
  allocate, arrange, execute, administer, prioritise, prioritize, set/set/set, define, champion, co-found, co-lead/co-led/co-led, partner, collaborate, appoint, campaign,
  compete, induct, shortlist, mediate, orchestrate, regulate, carry out/carried out/carried out, roll out/rolled out/rolled out, hand over/handed over/handed over,
  outsource, pilot, teach/taught/taught, train, coach, mentor, advise, counsel^, guide, onboard, educate, tutor, motivate, instruct, demonstrate, explain, present,
  speak/spoke/spoken, brief, consult, inspire, encourage, lecture, moderate, translate, interpret, inform, notify, remind, recommend, suggest, describe, clarify, welcome,
  escort, shadow, discuss, entertain, sell/sold/sold, win/won/won, negotiate, close, pitch, promote, market, persuade, acquire, retain, generate, upsell/upsold/upsold,
  convince, attract, engage, advertise, brand, price, prospect, earn, fundraise, sponsor, position, target, achieve, attain, reach, hit/hit/hit, meet/met/met, outperform,
  call, canvass, contact, network, follow up/followed up/followed up, cross-sell/cross-sold/cross-sold, influence, resell/resold/resold, publicise, publicize, phone,
  correspond, interact, analyse, analyze, research, study, investigate, measure, test, check, inspect, audit, review, evaluate, assess, compare, survey, interview, map*,
  forecast/forecast/forecast, predict, track, monitor, diagnose, identify, find/found/found, discover, examine, verify, validate, calculate, estimate, benchmark, profile,
  observe, experiment, simulate, prove, show/showed/shown, detect, classify, cluster, segment, scrape, query, visualise, visualize, report, trace, explore, read/read/read,
  learn, screen, sample, search, annotate, crawl, parse, extract, determine, derive, compute, quantify, specify, gather, seek/sought/sought, cross-check, double-check,
  question, rate, judge, tabulate, match, handle, process, prepare, maintain, operate, collect, pay/paid/paid, order, file, sort, enter, reconcile, answer, respond, reply,
  greet, dispatch, pack, stock, serve, support, assist, care, treat, dress, feed/fed/fed, bill, invoice, post, ledger, balance, settle, disburse, submit*, register, issue,
  approve, authorise, authorize, document, log*, archive, digitise, digitize, transcribe, type, book, purchase, procure, source, buy/bought/bought, supply, distribute,
  store, count, label^, weigh, load, transport, clear, escalate, troubleshoot/troubleshot/troubleshot, keep/kept/kept, hold/held/held, take/took/taken, give/gave/given,
  send/sent/sent, sterilise, sterilize, vaccinate, discharge, triage, chart, liaise, communicate, ensure, provide, perform, help, contribute, volunteer, work, use, apply,
  adopt, enforce, comply, protect, patrol*, guard, cater, commission, calibrate, service, overhaul, wire, excavate, join, attend, participate, complete, finish,
  undertake/undertook/undertaken, do/did/done, spend/spent/spent, gain, become/became/become, receive, qualify, rank, choose/chose/chosen, select, nominate, elect, award,
  reward, recognise, recognize, involve, expose, familiarise, familiarize, acquaint, note, list, include, offer, share, connect, link, combine, merge, split/split/split,
  separate, visit, travel^, relocate, transfer*, refer*, invest, fund, trade, hedge, value, insure, underwrite/underwrote/underwritten, lend/lent/lent, credit, debit,
  tender, bid/bid/bid, quote, contract, plead, argue, defend, litigate, notarise, sign, cultivate, harvest, irrigate, grind/ground/ground, drill, mount, polish, unload,
  wash, fill, equip*, navigate, accompany, alert, warn, avoid, sustain, obtain, nurture, satisfy, utilise, utilize, pass, act, follow, pick, catalogue, catalog, dedicate,
  deposit, mark, restock, replenish, scan*, upload, download, align, lubricate, dismantle, donate, exchange, export, import, forward, mail, rent, lease, recycle, retrieve,
  return, rotate, route, seal, switch, tag*, tally, wrap*, fit*, lay/laid/laid, proofread/proofread/proofread, vet*, enrol*, fulfil*, decorate, admit*, immunise, immunize,
  inject, bathe, look after/looked after/looked after`;

/** Openings that hide what you did, and why. The first match counts. */
export const WEAK_STARTS: readonly { pattern: RegExp; why: string }[] = [
  { pattern: /^(?:i (?:am|was) )?(?:responsible for|in charge of|accountable for)|^(?:key |my )?(?:responsibilities|duties|tasks|role)\b/i, why: "It names a duty, not what you did. Start with a verb: wrote, repaired, sold." },
  { pattern: /^(?:i )?(?:have )?(?:work(?:ed|ing)? (?:on|with|as|in|under|for))\b/i, why: "“Worked on” can mean anything. Which part did you do?" },
  { pattern: /^(?:i )?(?:have )?(?:help(?:ed|ing)?|assist(?:ed|ing)?|support(?:ed|ing)?|participat(?:ed|ing)|(?:was |got )?involved|contribut(?:ed|ing)|(?:was )?(?:a )?part of|associated with)\b/i, why: "It hides your part. Name the piece that was yours." },
  { pattern: /^(?:i )?(?:gain(?:ed|ing)|learn(?:ed|t|ing)|acquired|got (?:to|experience|exposure|knowledge)|exposure to|hands[- ]on|good knowledge|knowledge of|understanding of)\b/i, why: "It says what you got. A reader wants to know what they got." },
];
