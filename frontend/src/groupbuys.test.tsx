import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
const state=vi.hoisted(()=>({data:null as unknown,popular:null as unknown,error:"",loading:false,stale:false,paths:[] as Array<string|null>,user:{id:"synthetic-author",is_admin:false},reload:vi.fn()}));
vi.mock("./community",async()=>({...await vi.importActual<typeof import("./community")>("./community"),useCommunityResource:(path:string|null)=>{state.paths.push(path);return {data:path===null?null:path.includes("/comments?")?[]:state.data,error:state.error,loading:state.loading,stale:state.stale,reload:state.reload};}}));
vi.mock("./shared",async()=>({...await vi.importActual<typeof import("./shared")>("./shared"),useAuth:()=>({user:state.user,requireLogin:()=>true})}));
vi.mock("./release-data",async()=>({...await vi.importActual<typeof import("./release-data")>("./release-data"),usePublicResource:()=>({data:state.popular,error:state.error,loading:state.loading,reload:state.reload})}));
vi.mock("./measurement",()=>({useExposure:()=>({ref:{current:null},click:vi.fn()})}));
import { AdminGroupbuyReport, BROKER_NOTICE, DemandGroupbuyLink, GroupbuyDetail, GroupbuyEditor, GroupbuyIssueForm, GroupbuyFeed, groupbuyDraft, groupbuyListQuery, kstInput, kstInstant, publicSellerUrl, validateGroupbuyDraft, type Groupbuy } from "./groupbuys";
const item:Groupbuy={id:"synthetic-g1",title:"합성 검증 공구",body:"테스트만을 위한 합성 공구 안내입니다.",category:"수유·이유식",seller_name:"합성 판매처",seller_url:"https://seller.example.org/deal",price:null,shipping_fee:null,unit:"",price_conditions:"판매처에서 조건 확인",expires_at:"2099-01-01T00:00:00Z",source_checked_at:"2026-11-06T00:00:00Z",author:{id:"synthetic-author",nickname:"합성 작성자"},created_at:"2026-11-06T01:00:00Z",updated_at:null,revision:2,own:true,can_edit:true,status:"active",review_state:"clear",queried_at:"2026-11-06T02:00:00Z",broker_notice:BROKER_NOTICE};
function feed(path="/",mine=false){return renderToStaticMarkup(<MemoryRouter initialEntries={[path]}><GroupbuyFeed mine={mine}/></MemoryRouter>);}
function detail(){return renderToStaticMarkup(<MemoryRouter initialEntries={["/groupbuys/synthetic-g1"]}><Routes><Route path="/groupbuys/:id" element={<GroupbuyDetail/>}/></Routes></MemoryRouter>);}
beforeEach(()=>{state.data={items:[item],has_more:false,queried_at:item.queried_at};state.paths=[];state.popular=null;state.loading=false;state.error="";state.stale=false;vi.stubGlobal("sessionStorage",{getItem:()=>null,setItem:vi.fn(),removeItem:vi.fn()});});afterEach(()=>vi.unstubAllGlobals());
describe("private groupbuy saves", () => {
 it.each([false, true])("reflects the account save state on the card and detail (%s)", saved => {
   state.data = {items: [{...item, saved}], has_more: false, queried_at: item.queried_at};
   const card = feed();
   state.data = {...item, saved};
   for (const html of [card, detail()]) {
     expect(html).toContain('aria-label="' + item.title + ' 찜하기"');
     expect(html).toContain('aria-pressed="' + saved + '"');
     expect(html).toContain(saved ? "찜했어요" : "찜하기");
   }
 });
});
describe("current groupbuy discovery and honest external commerce",()=>{
 it("numbers real pages, marks the current page and hides controls for one page", () => {
   state.data = {items: [item], total: 37, has_more: false, queried_at: item.queried_at};
   const second = feed("/?page=1");
   expect(second).toContain('aria-label="2페이지" aria-current="page"');
   expect(second).not.toContain('aria-label="3페이지"');
   expect(second).toContain("전체 37개 중 21–21개 표시");
   state.data = {items: [item], total: 1, has_more: false, queried_at: item.queried_at};
   expect(feed()).not.toContain('aria-label="공구 목록 페이지"');
 });
 it("keeps the number row bounded and offers a direct jump to the last page", () => {
   state.data = {items: [item], total: 200, has_more: true, queried_at: item.queried_at};
   const middle = feed("/?page=5");
   expect(middle.match(/aria-label="\d+페이지"/g)).toHaveLength(5);
   expect(middle).toContain('aria-label="6페이지" aria-current="page"');
   expect(middle).toContain('<option value="9">10 / 10</option>');
 });
 it("shows verified order conditions and the community comment entry",()=>{
  state.data={...item,order_minimum:1,order_step:1,option_labels:["베이지 순차 출고"],fulfillment_notes:["일반 배송 1~3일"],return_note:"반송비 구매자 부담"};
  const html=detail();
  for(const text of ["주문 최소 수량","구매 단위","공구 성사 수량","베이지 순차 출고","일반 배송 1~3일","반송비 구매자 부담","이 육아템, 함께 이야기해요","댓글 작성","커뮤니티 게시판 보기"])expect(html).toContain(text);
  expect(state.paths.some(path=>path?.includes("/groupbuys/synthetic-g1/comments?"))).toBe(true);
 });
 it("labels virtual demonstrations and suppresses the seller link",()=>{
  state.data={...item,is_demo:true,own:false};
  const html=detail();
  expect(html).toContain("시연용 데이터입니다");
  expect(html).not.toContain('href="https://seller.example.org/deal"');
 });
 it("only shows known shipping terms and respects date-only seller deadlines",()=>{
   function card(extra: Partial<Groupbuy>) {
     state.data={items:[{...item,expires_at:"",source_type:"seller_page",...extra}],has_more:false,queried_at:item.queried_at};
     return feed();
   }
   expect(card({source_fresh_until:"2099-01-01T13:00:00Z"})).not.toContain("groupbuy-quick-facts");
   expect(card({shipping_fee:0})).toContain("<dt>배송비</dt><dd>무료배송</dd>");
   expect(card({shipping_fee:3000})).toContain("<dt>배송비</dt><dd>3,000원</dd>");
   const conditional=card({fulfillment_notes:["배송비 3,000원 · 100,000원 이상 구매 시 무료"]});
   expect(conditional).toContain("<dd>3,000원 · 100,000원 이상 구매 시 무료</dd>");
   for(const terms of ["공구 마감일은 2026-11-25입니다.", "기본형 기준입니다. 판매처 공구 기간은 2026.11.20~2026.11.25입니다."]){
     expect(card({price_conditions:terms})).toContain("<dt>마감</dt><dd>2026.11.25</dd>");
   }
   expect(card({price_conditions:"공구 마감일은 2026-02-30입니다."})).not.toContain("<dt>마감</dt>");
   expect(card({expires_at:"2026-11-25T14:59:00Z"})).toContain("<dt>마감</dt><dd>2026.11.25 23:59</dd>");
 });
 it("lists actual supplied records with unknown amounts and distinct ended state",()=>{state.data={items:[item,{...item,id:"ended-g2",status:"ended",can_edit:false}],has_more:true,queried_at:item.queried_at};const html=feed();expect(html).toContain("공구 찾기");expect(html).toContain("가격 정보 미확인");expect(html).not.toContain("<dt>배송비</dt>");expect(html).not.toContain("0원");expect(html).toContain('class="groupbuy-status ended"');expect(html).toContain("종료");expect(html).toContain("공유 2026.11.06 10:00");expect(html).toContain("마감 임박순");expect(html).toContain("공구 목록 페이지");expect(state.paths[0]).toContain("status=active&sort=ending&limit=20&offset=0");});
 it("keeps searchable listings ahead of editorial highlights on home",()=>{state.popular=[{id:"d-popular",title:"합성 인기 수요",category:"수유·이유식",author:item.author,created_at:item.created_at,interest_count:12,comment_count:2,linked_groupbuy:item}];const html=feed();expect(html.indexOf("판매처에서 확인할 공구")).toBeGreaterThan(html.indexOf("공구 검색 조건"));expect(html.indexOf("관심이 많은 공구 수요")).toBeGreaterThan(html.indexOf("공구 검색 조건"));expect(html).toContain('href="/demands/d-popular"');expect(html).toContain("관심 12명");expect(html).toContain("연결된 공구: "+item.title);expect(feed("/?q=검색")).not.toContain("관심이 많은 공구 수요");});
 it("keeps search, category, status, sorting and bounded page in the API query",()=>{const params=new URLSearchParams("q=기저귀&category=위생&status=ended&sort=recent&page=2");expect(Object.fromEntries(new URLSearchParams(groupbuyListQuery(params)))).toEqual({q:"기저귀",category:"위생",status:"ended",sort:"recent",limit:"20",offset:"40"});expect(groupbuyListQuery(new URLSearchParams(),true)).toContain("status=all");expect(groupbuyListQuery(new URLSearchParams("status=private&sort=price&page=-4"))).toContain("status=active&sort=ending&limit=20&offset=0");});
 it("has no fabricated fallback when no groupbuys exist and distinguishes network errors",()=>{state.data={items:[],has_more:false,queried_at:item.queried_at};let html=feed();expect(html).toContain("등록된 공구 정보가 없습니다.");expect(html).not.toContain(item.title);state.error="네트워크 오류";html=feed();expect(html).toContain("네트워크 오류");expect(html).not.toContain("등록된 공구 정보가 없습니다.");});
 it("shows hidden own records without a broken public-detail or seller action",()=>{state.data={items:[{...item,status:"hidden"}],has_more:false,queried_at:item.queried_at};const html=feed("/my/groupbuys",true);expect(state.paths[0]).toContain("/release/groupbuys/mine?");expect(html).toContain("운영 조치로 공개되지 않는 정보");expect(html).toContain("내 숨긴 공구 삭제");expect(html).not.toContain('href="/groupbuys/synthetic-g1"');expect(html).not.toContain('href="https://seller.example.org');});
 it("displays broker responsibility before the explicit external seller action",()=>{state.data=item;const html=detail();expect(html).toContain(BROKER_NOTICE);expect(html.indexOf(BROKER_NOTICE)).toBeLessThan(html.indexOf('href="https://seller.example.org/deal"'));expect(html).not.toContain('<summary>판매처로 이동 안내</summary>');expect(html).toContain('판매처에서 공구 확인 · 새 탭');expect(html).toContain('target="_blank" rel="noopener noreferrer"');expect(html).toContain("조회");expect(html).toContain('href="/groupbuys/synthetic-g1/public"');expect(html).toContain("공구 종료");expect(html).toContain("내 공구 삭제");expect(html).toContain("공구 조건은 공유 시점 기준");expect(html).not.toContain("구매 완료");});
 it("shows ended and review-required information without offering edit or reopen",()=>{state.data={...item,status:"ended",can_edit:false,review_state:"needs_review"};const html=detail();expect(html).toContain("이 공구는 종료됐어요.");expect(html.indexOf("진행 중인 공구 보기")).toBeLessThan(html.indexOf("공구 핵심 조건"));expect(html).toContain("정보 확인 필요");expect(html).not.toContain("공구 정보 수정");expect(html).not.toContain(">공구 종료</button>");});
 it("does not render an unsafe seller URL or unsafe user HTML",()=>{state.data={...item,seller_url:"javascript:alert(1)",body:"<script>synthetic</script>"};const html=detail();expect(html).toContain("&lt;script&gt;");expect(html).not.toContain("href=\"javascript:");expect(html).toContain("현재 판매처의 공구 진행을 확인할 수 없어");});
 it("does not redisplay retained detail text after the server withdraws visibility",()=>{state.data=item;state.error="공구 정보를 찾을 수 없습니다.";state.stale=true;const html=detail();expect(html).toContain(state.error);expect(html).not.toContain(item.body);expect(html).not.toContain('href="https://seller.example.org/deal"');});
 it("identifies an ordinary information report by title without exposing its internal UUID",()=>{const html=renderToStaticMarkup(<MemoryRouter><GroupbuyIssueForm item={item} reload={()=>{}}/></MemoryRouter>);expect(html).toContain("제보 대상 공구: "+item.title+"</p>");expect(html).not.toContain(item.id);});
 it("requires source checks and preserves explicit privacy/direct-transfer guidance in sharing",()=>{const html=renderToStaticMarkup(<MemoryRouter><GroupbuyEditor onSaved={()=>{}}/></MemoryRouter>);expect(html).toContain("직접 거래 요청");expect(html).toContain("계좌 이체·연락처 교환");expect(html).toContain("출처를 직접 확인한 일시 (한국 시간)");expect(html).toContain("응답이 지연되면 자동 재전송하지 않습니다.");expect(html).not.toContain(item.title);});
});
describe("public HTTPS and Korean-time input boundaries",()=>{
 it("allows HTTPS public hosts and rejects credentials, local/IP, malformed and control-character destinations",()=>{expect(publicSellerUrl("https://seller.example.org/path?a=1#conditions")).toBe("https://seller.example.org/path?a=1#conditions");for(const value of ["http://seller.example.org","javascript:alert(1)","https://u:p@seller.example.org","https://localhost/x","https://shop.local/x","https://127.0.0.1/x","https://10.1.2.3/x","https://[::1]/x","https://seller.example.org:8443/x","https://seller..example.org/x","https://seller.example.org\\x","https://seller.example.org/\nx"])expect(publicSellerUrl(value),value).toBeNull();});
 it("converts datetime-local as Korean time independent of machine timezone and rejects normalized dates",()=>{expect(kstInstant("2026-11-06T09:00")).toBe("2026-11-06T00:00:00.000Z");expect(kstInput("2026-11-06T00:00:00Z")).toBe("2026-11-06T09:00");for(const value of ["2026-02-30T09:00","2026-11-06T25:00","2026-11-06","0000-01-01T00:00"])expect(kstInstant(value)).toBeNull();});
 it("keeps minimum quantity optional and rejects zero, fractions and negative inputs",()=>{const now=Date.parse("2026-11-06T02:00:00Z"),draft=groupbuyDraft(item);expect(validateGroupbuyDraft(draft,now).minimum_quantity).toBeNull();expect(validateGroupbuyDraft({...draft,minimum_quantity:"5"},now).minimum_quantity).toBe(5);expect(validateGroupbuyDraft({...draft,minimum_quantity:"1000000000"},now).minimum_quantity).toBe(1000000000);for(const value of ["0","-1","1.5","1000000001"])expect(()=>validateGroupbuyDraft({...draft,minimum_quantity:value},now)).toThrow("최소 수량");});
 it("uses null for unknown money and rejects invalid amounts, expired deals and invented future source checks",()=>{const now=Date.parse("2026-11-06T02:00:00Z"),draft=groupbuyDraft(item);const input=validateGroupbuyDraft(draft,now);expect(input.price).toBeNull();expect(input.shipping_fee).toBeNull();expect(input.source_checked_at).toBe("2026-11-06T00:00:00.000Z");expect(()=>validateGroupbuyDraft({...draft,price:"-1"},now)).toThrow("가격");expect(()=>validateGroupbuyDraft({...draft,shipping_fee:"1.5"},now)).toThrow("배송비");expect(()=>validateGroupbuyDraft({...draft,expires_at:"2026-11-06T10:00"},now)).toThrow("종료 일시");expect(()=>validateGroupbuyDraft({...draft,source_checked_at:"2026-11-07T10:00"},now)).toThrow("출처 확인");expect(()=>validateGroupbuyDraft({...draft,body:"짧음"},now)).toThrow("공구 내용");});
});
describe("demand linking and exact admin review",()=>{
 it("shows an existing public link to everyone but author-only controls and paged choices",()=>{const demand={id:"d1",title:"합성 수요",body:"합성 수요 내용",category:"위생",author:item.author,created_at:item.created_at,revision:4,interest_count:0,interested:false,comment_count:0,own:true,post_type:"demand" as const,linked_groupbuy:item};state.data={items:[item],has_more:true,queried_at:item.queried_at};let html=renderToStaticMarkup(<MemoryRouter><DemandGroupbuyLink demand={demand} reload={()=>{}}/></MemoryRouter>);expect(html).toContain("진행 중 공구 연결·해제");expect(html).toContain("공구 목록 페이지");expect(html).toContain("연결 해제");html=renderToStaticMarkup(<MemoryRouter><DemandGroupbuyLink demand={{...demand,own:false}} reload={()=>{}}/></MemoryRouter>);expect(html).toContain('href="/groupbuys/synthetic-g1"');expect(html).not.toContain("진행 중 공구 연결·해제");expect(html).not.toContain("진행 중 공구 연결</summary>");expect(html).not.toContain(">연결 해제</button>");const unlinked=renderToStaticMarkup(<MemoryRouter><DemandGroupbuyLink demand={{...demand,own:false,linked_groupbuy:null}} reload={()=>{}}/></MemoryRouter>);expect(unlinked).toContain("진행 중 공구 연결</summary>");expect(state.paths.at(-1)).toContain("limit=20&offset=0");});
 it("keeps report, groupbuy, source and required action distinct and does not invent completion",()=>{const report={id:"r-synthetic",groupbuy_id:item.id,reason:"합성 가격 오류 제보",status:"active" as const,created_at:item.created_at,resolved_at:null,resolved_by:null,action:null,note:"",groupbuy:item};const html=renderToStaticMarkup(<MemoryRouter><AdminGroupbuyReport report={report} reload={()=>{}}/></MemoryRouter>);expect(html).toContain("제보 ID: r-synthetic · 공구 ID: synthetic-g1");expect(html).toContain("운영자 공구 원문 검토");for(const action of ["hide","needs_review","dismiss"])expect(html).toContain('value="'+action+'"');expect(html).not.toContain('value="suspend"');expect(html).toContain('minLength="2"');expect(html).toContain('maxLength="1000"');expect(html).toContain("처리 시각: 아직 처리하지 않음");expect(html).not.toContain("실제 처리:");});
 it("renders resolved action/actor/time without repeated review controls",()=>{const report={id:"r-done",groupbuy_id:item.id,reason:"합성 제보",status:"resolved" as const,created_at:item.created_at,resolved_at:item.queried_at,resolved_by:"operator-synthetic",action:"needs_review" as const,note:"확인 필요",groupbuy:item};const html=renderToStaticMarkup(<MemoryRouter><AdminGroupbuyReport report={report} reload={()=>{}}/></MemoryRouter>);expect(html).toContain("적용한 조치: 정보 확인 필요 표시");expect(html).toContain("운영자 ID: operator-synthetic");expect(html).not.toContain("대상과 처리 확인 후 적용");});
});

it("offers category links before advanced filters and preserves the applied search",()=>{
 const html=feed("/?q=칫솔&category=목욕·위생&page=2&sort=recent");
 expect(html).toContain('aria-label="공구 카테고리 바로 선택"');
 expect(html).toMatch(/<a[^>]*aria-current="true"[^>]*>목욕·위생<\/a>/);
 expect(html).toContain('href="/?q=%EC%B9%AB%EC%86%94&amp;category=%EC%99%B8%EC%B6%9C%C2%B7%EC%95%88%EC%A0%84&amp;page=0&amp;sort=recent"');
 expect(html).toContain('href="/demands?post_type=question"');
});

it("keeps category navigation inside the member's shared list",()=>{
 const html=feed('/my/groupbuys?q=칫솔',true);
 expect(html).toContain('href="/my/groupbuys?q=%EC%B9%AB%EC%86%94&amp;category=&amp;page=0"');
});

it("does not send visitors to an ended seller page",()=>{state.data={...item,status:"ended",source_type:"seller_page"};const html=detail();expect(html).not.toContain('href="https://seller.example.org/deal"');expect(html).toContain("현재 판매처의 공구 진행을 확인할 수 없어");});
