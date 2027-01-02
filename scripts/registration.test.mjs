import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
const source = await readFile(new URL('../src/lib/registration.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 } }).outputText.replace(/(['"])libphonenumber-js\1/g, JSON.stringify(import.meta.resolve('libphonenumber-js')));
const r = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
const now = new Date('2027-01-02T12:00:00Z');
function valid(ids = ['divine-3']) {
 const input = r.emptyRegistration();
 Object.assign(input.person, { firstName: 'Example', email: 'example@example.test', phoneNumber: '9999999999', dob: '1990-01-01', gender: 'Male', maritalStatus: 'Single', state: 'Goa', city: 'Panaji', postalCode: '403001', address1: 'Synthetic test address' });
 Object.assign(input, { productId: ids[0], selections: ids.map(id => ({productId:id,sessionId:`${id}-session`,havan:false})), referral:'Website',bookingConsent:true,termsConsent:true });
 return input;
}
test('first name is required while middle and last names are optional', () => {
 const i=valid();assert.deepEqual(r.validateRegistration(i,0,now),{});i.person.firstName='';assert.ok(r.validateRegistration(i,0,now)['person.firstName']);
 i.person.firstName='Example';i.person.middleName='Middle';i.person.lastName='Last';assert.equal(r.personFullName(i.person),'Example Middle Last');
});
test('adult age boundary blocks under 18 and impossible/future dates', () => {
 assert.equal(r.ageOnDate('2009-01-02',now),18);assert.equal(r.ageOnDate('2009-01-03',now),17);assert.equal(r.ageOnDate('2026-02-30',now),-1);assert.equal(r.ageOnDate('2028-01-01',now),-1);
 const i=valid();i.person.dob='2015-01-01';assert.match(r.validateRegistration(i,0,now)['person.dob'],/18\+/);
});
test('gender and marital status are mandatory and reject prefer-not-to-say', () => {
 const i=valid();for(const v of ['', 'Prefer not to say','Prefer not to answer']) {i.person.gender=v;i.person.maritalStatus=v;const e=r.validateRegistration(i,0,now);assert.ok(e['person.gender']);assert.ok(e['person.maritalStatus']);}
});
test('empty emergency contact remains optional', () => {assert.deepEqual(r.validateRegistration(valid(),0,now),{});});
test('phone country, calling code and national number must agree', () => {
 const i=valid();assert.equal(r.canonicalPhone(i.person),'+919999999999');
 i.person.phoneCode='+1';assert.ok(r.validateRegistration(i,0,now)['person.phoneNumber']);
 Object.assign(i.person,{phoneCountry:'US',phoneCode:'+1',phoneNumber:'2025550123'});assert.equal(r.canonicalPhone(i.person),'+12025550123');
 i.person.phoneNumber='123';assert.ok(r.validateRegistration(i,0,now)['person.phoneNumber']);i.person.phoneCountry='ZZ';assert.equal(r.canonicalPhone(i.person),'');
});
test('India requires a valid PIN, international postal formats are retained', () => {
 const i=valid();for(const postalCode of ['abc','12345','012345']){i.person.postalCode=postalCode;assert.ok(r.validateRegistration(i,0,now)['person.postalCode']);}
 Object.assign(i.person,{country:'United Kingdom',postalCode:'SW1A 1AA'});assert.deepEqual(r.validateRegistration(i,0,now),{});
});
test('bundle selections are rejected while individual products remain selectable', () => {
 assert.equal(r.REGISTRATION_PRODUCTS.length,41);
 for(const p of r.REGISTRATION_PRODUCTS.filter(p=>/bundle/i.test(p.name))) {const i=valid([p.id]);assert.ok(r.validateRegistration(i,1,now).selections,p.name);}
 assert.deepEqual(r.validateRegistration(valid(['chakra-1','chakra-2']),1,now),{});
});
test('multiple products, attendees and token prices use server-derived totals', () => {
 const i=valid(['chakra-1','chakra-2']);i.dependents=[r.emptyDependent('minor')];i.paymentChoice='token';const t=r.registrationTotals(i);
 assert.equal(t.people,2);assert.equal(t.total,83000);assert.equal(t.token,20000);assert.equal(t.due,20000);assert.equal(t.balance,63000);assert.equal(t.lines.length,2);
 i.dependents=[];assert.equal(r.registrationTotals(i).total,41500);
});
test('duplicate, unavailable and cross-programme product selections are rejected', () => {
 for(const ids of [['chakra-1','chakra-1'],['chakra-7'],['healing-1'],['chakra-1','divine-3']])assert.ok(r.validateRegistration(valid(ids),1,now).selections);
});
test('multiple session dates require a valid available date for each selected product', () => {
 const p=r.REGISTRATION_PRODUCTS.find(p=>p.id==='divine-3'),i=valid();
 try{p.sessions=[{id:'date-a',label:'Session A',startDate:'2027-02-01',endDate:'2027-02-01',available:true},{id:'date-b',label:'Session B',startDate:'2027-03-01',endDate:'2027-03-01',available:true}];
 assert.ok(r.validateRegistration(i,1,now)['session.divine-3']);i.selections[0].sessionId='date-b';assert.deepEqual(r.validateRegistration(i,1,now),{});
 p.sessions[1].available=false;assert.ok(r.validateRegistration(i,1,now)['session.divine-3']);
 }finally{delete p.sessions;}
});
test('minor and adult attendee age classifications cannot be bypassed', () => {
 const i=valid(),d={...r.emptyDependent('minor'),fullName:'Child',dob:'2015-01-01',relationship:'Son'};i.dependents=[d];assert.deepEqual(r.validateRegistration(i,2,now),{});
 d.dob='1990-01-01';assert.ok(r.validateRegistration(i,2,now)['dependents.0.dob']);d.attendeeType='adult';d.guardianContact=false;assert.ok(r.validateRegistration(i,2,now)['dependents.0.email']);
 d.dob='2015-01-01';assert.ok(r.validateRegistration(i,2,now)['dependents.0.dob']);
});
test('registrant contact can be reused for minors and adults when opted in', () => {
 const i=valid();i.dependents=[{...r.emptyDependent('minor'),fullName:'Child',dob:'2015-01-01',relationship:'Son'}];const n=r.normalizeRegistration(i);
 assert.equal(n.dependents[0].email,i.person.email);assert.equal(n.dependents[0].phone,'+919999999999');assert.equal(n.dependents[0].address1,i.person.address1);
 i.dependents[0].attendeeType='adult';i.dependents[0].dob='1990-01-01';assert.deepEqual(r.validateRegistration(i,2,now),{});
 i.dependents[0].guardianContact=false;assert.ok(r.validateRegistration(i,2,now)['dependents.0.email']);
});
test('seats are required for every in-person attendee, not online attendees', () => {
 const i=valid(['chakra-1']);i.dependents=[{...r.emptyDependent('minor'),fullName:'Child',dob:'2015-01-01',relationship:'Son'}];assert.ok(r.validateRegistration(i,2,now).seat);assert.ok(r.validateRegistration(i,2,now)['dependents.0.seat']);
 i.seat=r.SEAT_OPTIONS[0];i.dependents[0].seat=r.SEAT_OPTIONS[1];assert.deepEqual(r.validateRegistration(i,2,now),{});
 i.selections=valid().selections;assert.deepEqual(r.validateRegistration(i,2,now),{});assert.equal(r.normalizeRegistration(i).seat,'');
});
test('new seat labels match the requested options',()=>assert.deepEqual(r.SEAT_OPTIONS,['Meditation chair with back support [Front Section]','Sofa [Back Section]']));
test('Havan totals recompute, and free programmes cannot accept a false token option',()=>{
 const i=valid(['mahashivratri']);i.selections[0].havan=true;i.dependents=[r.emptyDependent('minor')];assert.equal(r.registrationTotals(i).total,1000);i.selections[0].havan=false;assert.equal(r.registrationTotals(i).total,0);
 i.paymentChoice='none';assert.deepEqual(r.validateRegistration(i,3,now),{});i.paymentChoice='token';assert.ok(r.validateRegistration(i,3,now).paymentChoice);
});
test('token option is limited to configured products and requires balance consent',()=>{
 const i=valid(['chakra-2']);i.paymentChoice='token';assert.ok(r.validateRegistration(i,3,now).balanceConsent);i.balanceConsent=true;assert.deepEqual(r.validateRegistration(i,3,now),{});
 const j=valid();j.paymentChoice='token';assert.ok(r.validateRegistration(j,3,now).paymentChoice);j.paymentChoice='ashram';assert.ok(r.validateRegistration(j,3,now).paymentChoice);
});
test('volunteer is individual and has no unrelated paid session',()=>{
 const i=valid(['volunteer']);i.volunteerReason='Offer my time';i.paymentChoice='none';assert.deepEqual(r.validateRegistration(i,undefined,now),{});assert.equal(r.registrationTotals(i).total,0);
 i.dependents=[r.emptyDependent('minor')];assert.ok(r.validateRegistration(i,2,now).dependents);
});
test('malformed values and more than three attendees are rejected',()=>{
 for(const value of [null,[],{person:null},{...valid(),person:{...valid().person,firstName:5}},{...valid(),dependents:new Array(4).fill({})},{...valid(),selections:'invalid'}])assert.throws(()=>r.parseRegistration(value));
});
test('posted totals and old healing interests are ignored',()=>{
 const v={...valid(),total:0,headcount:99,paymentStatus:'paid',healthInterests:['Kidney']};const parsed=r.parseRegistration(v);
 assert.equal(parsed.total,undefined);assert.equal(parsed.paymentStatus,undefined);assert.deepEqual(parsed.healthInterests,[]);assert.equal(r.registrationTotals(parsed).total,199);
});
test('required policy and booking consent are enforced; marketing is optional',()=>{
 const i=valid();assert.deepEqual(r.validateRegistration(i,3,now),{});i.bookingConsent=false;i.termsConsent=false;const e=r.validateRegistration(i,3,now);assert.ok(e.bookingConsent);assert.ok(e.termsConsent);
});
