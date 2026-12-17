// "use client";

// import { useEffect, useState, useCallback, useMemo, useRef, } from "react";
// import { supabase } from "../lib/supabaseClient";
// import { resolveAccess } from "../lib/customerAccess";
// import BrandLogo from "../components/BrandLogo";
// import {
//   clearDisclaimerAcceptance,
//   hasAcceptedDisclaimer,
// } from "../lib/disclaimer";
// import {
//   Table,
//   Image,
//   Input,
//   message,
//   Pagination,
//   Button,
//   ConfigProvider,
//   Grid,
// } from "antd";
// import { LogoutOutlined, SearchOutlined } from "@ant-design/icons";
// import styles from "./pricelist.module.css";
// import { useRouter } from "next/navigation";
// import { logCustomerActivity } from "../lib/customerActivity";

// // ===============================================
// // GLOBAL CONFIGURATION
// // ===============================================

// const PAGE_SIZE_HINT = 15;


// // ===============================================
// // HELPER FUNCTIONS
// // ===============================================

// /**
//  * Formats prices.
//  */
// const formatPrice = (price: any) => {
//   const cleanPrice = String(price ?? "").replace(/[^\d.]/g, "");
//   const numericPrice = parseFloat(cleanPrice);

//   if (isNaN(numericPrice) || numericPrice <= 0) {
//     return "-";
//   }

//   return `${numericPrice}`;
// };

// const renderPrice = (price: any) => (
//   <span className={styles.price}>{formatPrice(price)}</span>
// );

// /**
//  * Formats GST.
//  */
// const formatGST = (gst: any) => {
//   if (gst === null || gst === undefined || gst === "") {
//     return "-";
//   }

//   const value = String(gst).trim();

//   if (value.includes("%")) {
//     return value;
//   }

//   return `${value}%`;
// };

// /**
//  * Groups and sorts data,
//  * setting rowSpan for SL No and Item.
//  */
// const getGroupedData = (data: any[]) => {
//   let count = 0;
//   const groupedData: any[] = [];

//   const sortedData = [...data].sort((a, b) => {
//     // 1. PRIMARY SORT: sl_no
//     const aSl = Number(a.sl_no) || 0;
//     const bSl = Number(b.sl_no) || 0;

//     if (aSl !== bSl) {
//       return aSl - bSl;
//     }

//     // 2. SECONDARY SORT: sub_order
//     const aOrder = Number(a.sub_order) || 0;
//     const bOrder = Number(b.sub_order) || 0;

//     if (aOrder !== bOrder) {
//       return aOrder - bOrder;
//     }

//     // 3. FINAL FALLBACK
//     const aItems = a.items || "";
//     const bItems = b.items || "";

//     return (
//       aItems.localeCompare(bItems) ||
//       (a.brand || "").localeCompare(b.brand || "")
//     );
//   });

//   for (let i = 0; i < sortedData.length; i++) {
//     const currentItem = sortedData[i];

//     // Check if this item is the start
//     // of a new SL No / Item group
//     if (
//       i === 0 ||
//       currentItem.sl_no !== sortedData[i - 1].sl_no ||
//       currentItem.items !== sortedData[i - 1].items
//     ) {
//       count = 1;

//       for (let j = i + 1; j < sortedData.length; j++) {
//         if (
//           sortedData[j].sl_no === currentItem.sl_no &&
//           sortedData[j].items === currentItem.items
//         ) {
//           count++;
//         } else {
//           break;
//         }
//       }

//       groupedData.push({
//         ...currentItem,
//         rowSpan: count,
//         isGroupStart: true,
//       });
//     } else {
//       groupedData.push({
//         ...currentItem,
//         rowSpan: 0,
//         isGroupStart: false,
//       });
//     }
//   }

//   return groupedData;
// };

// // ===============================================
// // ANT DESIGN TABLE COLUMNS
// // ===============================================

// const columns = [
//   {
//     title: "SL No",
//     dataIndex: "sl_no",
//     key: "sl_no",
//     align: "center" as const,

//     onCell: (record: any) => ({
//       rowSpan: record.rowSpan,
//     }),

//     width: 50,
//     fixed: "left" as const,
//   },

//   {
//     title: "Item",
//     dataIndex: "items",
//     key: "items",
//     align: "center" as const,

//     onCell: (record: any) => ({
//       rowSpan: record.rowSpan,
//     }),

//     render: (text: any, record: any) =>
//       record.rowSpan > 0 ? (
//         <span className={styles.itemName}>{text}</span>
//       ) : null,

//     width: 120,
//     fixed: "left" as const,
//   },

//   {
//     title: "Brand",
//     dataIndex: "brand",
//     key: "brand",
//     align: "center" as const,
//     width: 130,
//     fixed: "left" as const,

//     render: (text: any) =>
//       text ? <span className={styles.brandPill}>{text}</span> : "-",
//   },

//   {
//     title: "Single",
//     dataIndex: "single",
//     key: "single",
//     align: "center" as const,
//     render: (v: any) => (
//       <span className={`${styles.price} ${styles.priceMain}`}>
//         {formatPrice(v)}
//       </span>
//     ),
//     width: 70,
//   },

//   {
//     title: "5+",
//     dataIndex: "qty_5_plus",
//     key: "qty_5_plus",
//     align: "center" as const,
//     render: renderPrice,
//     width: 60,
//   },

//   {
//     title: "10+",
//     dataIndex: "qty_10_plus",
//     key: "qty_10_plus",
//     align: "center" as const,
//     render: renderPrice,
//     width: 60,
//   },

//   {
//     title: "20+",
//     dataIndex: "qty_20_plus",
//     key: "qty_20_plus",
//     align: "center" as const,
//     render: renderPrice,
//     width: 60,
//   },

//   {
//     title: "50+",
//     dataIndex: "qty_50_plus",
//     key: "qty_50_plus",
//     align: "center" as const,
//     render: renderPrice,
//     width: 60,
//   },

//   {
//     title: "100+",
//     dataIndex: "qty_100_plus",
//     key: "qty_100_plus",
//     align: "center" as const,
//     render: renderPrice,
//     width: 60,
//   },

//   {
//     title: "GST",
//     dataIndex: "gst",
//     key: "gst",
//     width: 70,
//     align: "center" as const,
//     render: (gst: any) => (
//       <span className={styles.gstPill}>{formatGST(gst)}</span>
//     ),
//   },

//   {
//     title: "MRP",
//     dataIndex: "mrp",
//     key: "mrp",
//     align: "center" as const,
//     render: renderPrice,
//     width: 70,
//   },

//   {
//     title: "Warranty",
//     dataIndex: "warranty",
//     key: "warranty",
//     align: "center" as const,
//     render: (w: any) => w || "-",
//     width: 60,
//   },

//   {
//     title: "Image",
//     dataIndex: "product_image",
//     key: "product_image",
//     align: "center" as const,

//     render: (imageUrl: string) =>
//       imageUrl ? (
//         <Image
//           src={imageUrl}
//           alt="Product"
//           style={{
//             maxWidth: "60px",
//             maxHeight: "60px",
//             objectFit: "cover",
//           }}
//         />
//       ) : (
//         "-"
//       ),

//     width: 80,
//   },
// ];

// // Mobile: pin only one compact column (SL No + Item + Brand combined)
// // so the price columns get most of the screen width.
// const mobileColumns = [
//   {
//     title: "Item",
//     dataIndex: "items",
//     key: "items_mobile",
//     fixed: "left" as const,
//     width: 110,
//     render: (text: any, record: any) => (
//       <div className={styles.mobileItemCell}>
//         {record.isGroupStart && (
//           <span className={styles.itemName}>
//             {record.sl_no ? `${record.sl_no}. ` : ""}
//             {text}
//           </span>
//         )}
//         {record.brand ? (
//           <span className={styles.brandPill}>{record.brand}</span>
//         ) : (
//           !record.isGroupStart && "-"
//         )}
//       </div>
//     ),
//   },
//   ...columns.slice(3),
// ];

// // ===============================================
// // CUSTOM HOOK:
// // GROUP-AWARE PAGINATION
// // ===============================================

// const useGroupAwarePagination = (
//   groupedData: any[],
//   currentPage: number,
//   pageSizeHint: number
// ) => {
//   const [pageBoundaries, setPageBoundaries] = useState<
//     { start: number; end: number }[]
//   >([]);

//   useEffect(() => {
//     if (!groupedData || groupedData.length === 0) {
//       setPageBoundaries([]);
//       return;
//     }

//     const boundaries: { start: number; end: number }[] = [];

//     let startIndex = 0;

//     while (startIndex < groupedData.length) {
//       let pageEnd = startIndex;

//       const targetEndIndex = Math.min(
//         startIndex + pageSizeHint,
//         groupedData.length
//       );

//       while (pageEnd < targetEndIndex) {
//         if (groupedData[pageEnd].isGroupStart) {
//           const groupSize = groupedData[pageEnd].rowSpan;

//           if (
//             pageEnd + groupSize > targetEndIndex &&
//             pageEnd > startIndex
//           ) {
//             break;
//           }
//         }

//         pageEnd++;
//       }

//       if (
//         pageEnd < groupedData.length &&
//         !groupedData[pageEnd].isGroupStart
//       ) {
//         while (
//           pageEnd < groupedData.length &&
//           !groupedData[pageEnd].isGroupStart
//         ) {
//           pageEnd++;
//         }
//       }

//       if (pageEnd === startIndex) {
//         pageEnd = targetEndIndex;
//       }

//       boundaries.push({
//         start: startIndex,
//         end: pageEnd,
//       });

//       startIndex = pageEnd;
//     }

//     setPageBoundaries(boundaries);
//   }, [groupedData, pageSizeHint]);

//   const pageCount = pageBoundaries.length;

//   const pageIndex = currentPage - 1;

//   const currentBoundary = pageBoundaries[pageIndex];

//   const currentData = useMemo(() => {
//     if (!currentBoundary) {
//       return [];
//     }

//     return groupedData.slice(
//       currentBoundary.start,
//       currentBoundary.end
//     );
//   }, [groupedData, currentBoundary]);

//   return {
//     currentData,
//     pageCount,
//   };
// };

// // ===============================================
// // MAIN COMPONENT
// // ===============================================

// export default function Home() {
//   const router = useRouter();
//   const screens = Grid.useBreakpoint();
//   const isMobile = screens.md === false;

//   const [checkingAuth, setCheckingAuth] = useState(true);
//   const [loggedInUser, setLoggedInUser] = useState<any>(null);
//   const [companyName, setCompanyName] = useState("");
//   const [loggingOut, setLoggingOut] = useState(false);
//   const [allProducts, setAllProducts] = useState<any[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [searchTerm, setSearchTerm] = useState("");
//   const loggingOutRef = useRef(false);

//   const [currentPage, setCurrentPage] = useState(1);

//   const [lastUpdated, setLastUpdated] = useState<string | null>(null);

//   // ===============================================
//   // FETCH LAST UPDATED (latest APPROVED price change)
//   // ===============================================

//   const fetchLastUpdated = useCallback(async () => {
//     try {
//       const {
//         data: { session },
//       } = await supabase.auth.getSession();

//       if (!session?.access_token) return;

//       const res = await fetch("/api/pricelist/last-updated", {
//         headers: {
//           Authorization: `Bearer ${session.access_token}`,
//         },
//       });

//       if (!res.ok) return;

//       const json = await res.json();
//       setLastUpdated(json.lastUpdated ?? null);
//     } catch (error) {
//       console.error("Unable to load last updated time:", error);
//     }
//   }, []);

//   // ===============================================
//   // FETCH PRODUCTS
//   // ===============================================

//   const fetchProducts = useCallback(async () => {
//     setLoading(true);

//     const { data, error } = await supabase
//       .from("products")
//       .select("*")
//       .order("sl_no", { ascending: true })
//       .order("items", { ascending: true });

//     if (error) {
//       console.error("Error fetching products:", error);

//       message.error("Failed to load products.");
//     } else {
//       setAllProducts(
//         (data || []).map((item: any) => ({
//           ...item,
//           key: item.id,
//         }))
//       );
//     }

//     setLoading(false);
//   }, []);

//   // ===============================================
//   // AUTOLOAD + REALTIME
//   // ===============================================

//   // useEffect(() => {
//   //   fetchProducts();

//   //   const channel = supabase
//   //     .channel("realtime-products-customer-pricelist")
//   //     .on(
//   //       "postgres_changes",
//   //       {
//   //         event: "*",
//   //         schema: "public",
//   //         table: "products",
//   //       },
//   //       (payload) => {
//   //         console.log(
//   //           "Realtime product update:",
//   //           payload
//   //         );

//   //         fetchProducts();
//   //       }
//   //     )
//   //     .subscribe();

//   //   return () => {
//   //     supabase.removeChannel(channel);
//   //   };
//   // }, [fetchProducts]);


//   useEffect(() => {
//     if (checkingAuth) {
//       return;
//     }

//     fetchProducts();
//     fetchLastUpdated();

//     const channel = supabase
//       .channel("realtime-products-customer-pricelist")
//       .on(
//         "postgres_changes",
//         {
//           event: "*",
//           schema: "public",
//           table: "products",
//         },
//         (payload) => {
//           console.log(
//             "Realtime product update:",
//             payload
//           );

//           fetchProducts();
//           fetchLastUpdated();
//         }
//       )
//       .subscribe();

//     return () => {
//       supabase.removeChannel(channel);
//     };
//   }, [fetchProducts, fetchLastUpdated, checkingAuth]);






//   useEffect(() => {
//   let alreadyEnded = false;

//   const handleSessionEnded = async () => {
//     // Manual Logout should create LOGOUT,
//     // not SESSION_ENDED.
//     if (loggingOutRef.current) {
//       return;
//     }

//     if (alreadyEnded) {
//       return;
//     }

//     alreadyEnded = true;

//     try {
//       const {
//         data: { session },
//       } = await supabase.auth.getSession();

//       if (!session?.access_token) {
//         return;
//       }

//       await fetch("/api/customer/session-ended", {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json",
//           Authorization: `Bearer ${session.access_token}`,
//         },
//         body: JSON.stringify({
//           reason: "browser_close",
//         }),
//         keepalive: true,
//       });
//     } catch (error) {
//       console.error(
//         "Unable to record SESSION_ENDED:",
//         error
//       );
//     }
//   };

//   const handlePageHide = () => {
//     handleSessionEnded();
//   };

//   window.addEventListener("pagehide", handlePageHide);

//   return () => {
//     window.removeEventListener("pagehide", handlePageHide);
//   };
// }, []);





//   useEffect(() => {
//     let mounted = true;

//     const checkAuthentication = async () => {
//       const {
//         data: { session },
//       } = await supabase.auth.getSession();

//       if (!session) {
//         router.replace("/login");
//         return;
//       }

//       // Only approved (invited) customers may view the price list
//       const access = await resolveAccess(session);

//       if (!mounted) return;

//       if (access.kind === "admin") {
//         router.replace("/admin");
//         return;
//       }

//       if (access.kind === "denied") {
//         await supabase.auth.signOut();
//         router.replace("/login");
//         return;
//       }

//       // Customer must accept the disclaimer before viewing prices
//       if (!hasAcceptedDisclaimer(session.user.id)) {
//         router.replace("/disclaimer");
//         return;
//       }

//       setLoggedInUser(session.user);
//       setCompanyName(access.customer.company_name || "");

//       setCheckingAuth(false);
//     };

//     checkAuthentication();

//     const {
//       data: { subscription },
//     } = supabase.auth.onAuthStateChange((event, session) => {
//       if (event === "SIGNED_OUT" || !session) {
//         router.replace("/login");
//       }
//     });

//     return () => {
//       mounted = false;
//       subscription.unsubscribe();
//     };
//   }, [router]);








//   // ===============================================
//   // handleLogout
//   // ===============================================




// const handleLogout = async () => {
//   try {
//     loggingOutRef.current = true;
//     setLoggingOut(true);

//       await logCustomerActivity({
//         actionType: "LOGOUT",
//         details: {
//           method: "manual",
//         },
//       });

//       const { error } = await supabase.auth.signOut();

//       if (error) {
//         console.error("Logout error:", error);
//         message.error("Unable to logout. Please try again.");
//         setLoggingOut(false);
//         return;
//       }

//       clearDisclaimerAcceptance();
//       router.replace("/login");
//     } catch (error) {
//       console.error("Logout error:", error);
//       message.error("Unable to logout. Please try again.");
//       setLoggingOut(false);
//     }
//   };

//   // ===============================================
//   // FILTER PRODUCTS
//   // ===============================================

//   const allFilteredProducts = useMemo(
//     () =>
//       allProducts.filter(
//         (product) =>
//           !searchTerm ||
//           (product.items &&
//             product.items
//               .toLowerCase()
//               .includes(searchTerm.toLowerCase())) ||
//           (product.brand &&
//             product.brand
//               .toLowerCase()
//               .includes(searchTerm.toLowerCase()))
//       ),
//     [allProducts, searchTerm]
//   );

//   // ===============================================
//   // GROUPED DATA
//   // ===============================================

//   const filteredAndGroupedData = useMemo(
//     () =>
//       getGroupedData(
//         allFilteredProducts
//       ),
//     [allFilteredProducts]
//   );

//   // ===============================================
//   // PAGINATION
//   // ===============================================

//   const {
//     currentData: paginatedData,
//     pageCount,
//   } = useGroupAwarePagination(
//     filteredAndGroupedData,
//     currentPage,
//     PAGE_SIZE_HINT
//   );

//   // ===============================================
//   // SEARCH
//   // ===============================================

//   // const handleSearch = (value: string) => {
//   //   setSearchTerm(value);
//   //   setCurrentPage(1);
//   // };




//   // Last search term written to the activity log (avoids duplicates)
//   const lastLoggedSearchRef = useRef("");

//   const logSearch = useCallback(
//     async (term: string) => {
//       const cleanSearch = term.trim();

//       if (cleanSearch.length < 2) return;
//       if (cleanSearch.toLowerCase() === lastLoggedSearchRef.current) return;

//       lastLoggedSearchRef.current = cleanSearch.toLowerCase();

//       const lower = cleanSearch.toLowerCase();
//       const matchingProducts = allProducts.filter(
//         (product) =>
//           (product.items &&
//             product.items.toLowerCase().includes(lower)) ||
//           (product.brand &&
//             product.brand.toLowerCase().includes(lower))
//       );

//       await logCustomerActivity({
//         actionType: "SEARCH",
//         details: {
//           search_term: cleanSearch,
//           results_count: matchingProducts.length,
//         },
//       });
//     },
//     [allProducts]
//   );

//   // Enter key / search button
//   const handleSearch = async (value: string) => {
//     setSearchTerm(value);
//     setCurrentPage(1);
//     await logSearch(value);
//   };

//   // Also record a search once the customer stops typing for 1.5 seconds
//   useEffect(() => {
//     const term = searchTerm.trim();

//     if (!term) {
//       lastLoggedSearchRef.current = "";
//       return;
//     }

//     const timer = setTimeout(() => {
//       logSearch(term);
//     }, 1500);

//     return () => clearTimeout(timer);
//   }, [searchTerm, logSearch]);




//   // ===============================================
//   // PAGE CHANGE
//   // ===============================================

//   const handlePageChange = (page: number) => {
//     setCurrentPage(page);
//   };

//   // ===============================================
//   // RANGE INFORMATION
//   // ===============================================

//   // While searching, show every matching row on one page.
//   // With an empty search box, fall back to normal pagination.
//   const isSearching = searchTerm.trim() !== "";

//   const tableData = isSearching
//     ? filteredAndGroupedData
//     : paginatedData;

//   const totalFilteredRows =
//     filteredAndGroupedData.length;

//   const currentPageDataSize =
//     paginatedData.length;

//   const startRange =
//     currentPageDataSize > 0
//       ? filteredAndGroupedData.indexOf(
//         paginatedData[0]
//       ) + 1
//       : 0;

//   const endRange =
//     startRange > 0
//       ? startRange +
//       currentPageDataSize -
//       1
//       : 0;





//   // ===============================================
//   // BEFORE RENDER
//   // ===============================================

//   const companyInitials =
//     (companyName || "EX")
//       .split(/\s+/)
//       .filter(Boolean)
//       .slice(0, 2)
//       .map((w) => w[0])
//       .join("")
//       .toUpperCase() || "EX";

//   const themeConfig = {
//     token: {
//       colorPrimary: "#2563eb",
//       borderRadius: 10,
//       fontFamily:
//         'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
//     },
//     components: {
//       Table: {
//         headerBg: "#f1f5f9",
//         headerColor: "#475569",
//         headerSplitColor: "transparent",
//         borderColor: "#e8edf3",
//         rowHoverBg: "#f5f9ff",
//       },
//     },
//   };

//   if (checkingAuth) {
//     return (
//       <div className={styles.loadingScreen}>
//         <span className={styles.loadingSpinner} />
//         Loading price list...
//       </div>
//     );
//   }

//   // ===============================================
//   // RENDER
//   // ===============================================

//   return (
//     <ConfigProvider theme={themeConfig}>
//       <div className={styles.page}>
//         {/* ================= TOP BAR ================= */}
//         <header className={styles.topBar}>
//           <div className={styles.topBarInner}>
//             <div className={styles.brand}>
//               <BrandLogo height={34} className={styles.topLogo} />
//               <div className={styles.brandDivider} />
//               <div className={styles.brandSub}>Customer Price List</div>
//             </div>

//             <div className={styles.userArea}>
//               {companyName && (
//                 <div className={styles.userChip}>
//                   <span className={styles.avatar}>{companyInitials}</span>
//                   <span className={styles.userText}>
//                     <span className={styles.userLabel}>Welcome</span>
//                     <span className={styles.userName}>{companyName}</span>
//                   </span>
//                 </div>
//               )}

//               <Button
//                 icon={<LogoutOutlined />}
//                 onClick={handleLogout}
//                 loading={loggingOut}
//                 className={styles.logoutButton}
//               >
//                 <span className={styles.logoutText}>Logout</span>
//               </Button>
//             </div>
//           </div>
//         </header>

//         <main className={styles.main}>
//           {/* ================= HERO / TOOLBAR ================= */}
//           <section className={styles.hero}>
//             <div className={styles.heroText}>
//               <h1 className={styles.heroTitle}>Product Price List</h1>
//               <p className={styles.heroSub}>
//                 <span className={styles.liveDot} />
//                 Live prices · {allProducts.length} products
//                 {lastUpdated && (
//                   <>
//                     <span className={styles.heroDivider}>·</span>
//                     <span className={styles.lastUpdated}>
//                       Last updated:{" "}
//                       <strong>
//                         {new Date(lastUpdated).toLocaleString("en-IN", {
//                           timeZone: "Asia/Kolkata",
//                           day: "2-digit",
//                           month: "short",
//                           year: "numeric",
//                           hour: "numeric",
//                           minute: "2-digit",
//                           hour12: true,
//                         })}
//                       </strong>
//                     </span>
//                   </>
//                 )}
//               </p>
//             </div>

//             <Input.Search
//               className={styles.search}
//               size="large"
//               placeholder="Search by item or brand"
//               allowClear
//               enterButton={<SearchOutlined />}
//               onSearch={handleSearch}
//               onChange={(e) => {
//                 setSearchTerm(e.target.value);
//                 setCurrentPage(1);
//               }}
//             />
//           </section>

//           {/* ================= TABLE CARD ================= */}
//           <section className={styles.tableCard}>
//             <div className={styles.tableWrapper}>
//               <Table
//                 className={styles.responsivePriceTable}
//                 columns={isMobile ? mobileColumns : columns}
//                 rowClassName={(r: any) =>
//                   isMobile && r.isGroupStart ? styles.groupStart : ""
//                 }
//                 dataSource={tableData}
//                 loading={loading}
//                 rowKey="id"
//                 pagination={false}
//                 bordered
//                 scroll={{
//                   x: "max-content",
//                 }}
//                 size="small"
//                 locale={{
//                   emptyText: isSearching
//                     ? `No products found for "${searchTerm.trim()}"`
//                     : "No products available",
//                 }}
//               />
//             </div>

//             {/* ================= FOOTER / PAGINATION ================= */}
//             {totalFilteredRows > 0 && (
//               <div className={styles.tableFooter}>
//                 <span className={styles.rangeText}>
//                   {isSearching
//                     ? `Showing all ${totalFilteredRows} matching items`
//                     : `Showing ${startRange}–${endRange} of ${totalFilteredRows} items`}
//                 </span>

//                 {!isSearching && (
//                   <Pagination
//                     current={currentPage}
//                     total={pageCount}
//                     pageSize={1}
//                     onChange={handlePageChange}
//                     showSizeChanger={false}
//                     size="small"
//                   />
//                 )}
//               </div>
//             )}
//           </section>

//           <footer className={styles.pageFooter}>
//             © {new Date().getFullYear()} EXOR Medical Systems · Confidential
//             price list for authorised customers only
//           </footer>
//         </main>
//       </div>
//     </ConfigProvider>
//   );
// }
















"use client";

import { useEffect, useState, useCallback, useMemo, useRef, } from "react";
import { supabase } from "../lib/supabaseClient";
import { resolveAccess } from "../lib/customerAccess";
import BrandLogo from "../components/BrandLogo";
import {
  clearDisclaimerAcceptance,
  hasAcceptedDisclaimer,
} from "../lib/disclaimer";
import {
  Table,
  Image,
  Input,
  message,
  Pagination,
  Button,
  ConfigProvider,
  Grid,
} from "antd";
import {
  DownOutlined,
  LogoutOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import styles from "./pricelist.module.css";
import { useRouter } from "next/navigation";
import { logCustomerActivity } from "../lib/customerActivity";

// ===============================================
// GLOBAL CONFIGURATION
// ===============================================

const PAGE_SIZE_HINT = 15;


// ===============================================
// HELPER FUNCTIONS
// ===============================================

/**
 * Formats prices.
 */
const formatPrice = (price: any) => {
  const cleanPrice = String(price ?? "").replace(/[^\d.]/g, "");
  const numericPrice = parseFloat(cleanPrice);

  if (isNaN(numericPrice) || numericPrice <= 0) {
    return "-";
  }

  return `${numericPrice}`;
};

const renderPrice = (price: any) => (
  <span className={styles.price}>{formatPrice(price)}</span>
);

/**
 * Formats GST.
 */
const formatGST = (gst: any) => {
  if (gst === null || gst === undefined || gst === "") {
    return "-";
  }

  const value = String(gst).trim();

  if (value.includes("%")) {
    return value;
  }

  return `${value}%`;
};

/**
 * Groups and sorts data,
 * setting rowSpan for SL No and Item.
 */
const getGroupedData = (data: any[]) => {
  let count = 0;
  const groupedData: any[] = [];

  const sortedData = [...data].sort((a, b) => {
    // 1. PRIMARY SORT: sl_no
    const aSl = Number(a.sl_no) || 0;
    const bSl = Number(b.sl_no) || 0;

    if (aSl !== bSl) {
      return aSl - bSl;
    }

    // 2. SECONDARY SORT: sub_order
    const aOrder = Number(a.sub_order) || 0;
    const bOrder = Number(b.sub_order) || 0;

    if (aOrder !== bOrder) {
      return aOrder - bOrder;
    }

    // 3. FINAL FALLBACK
    const aItems = a.items || "";
    const bItems = b.items || "";

    return (
      aItems.localeCompare(bItems) ||
      (a.brand || "").localeCompare(b.brand || "")
    );
  });

  for (let i = 0; i < sortedData.length; i++) {
    const currentItem = sortedData[i];

    // Check if this item is the start
    // of a new SL No / Item group
    if (
      i === 0 ||
      currentItem.sl_no !== sortedData[i - 1].sl_no ||
      currentItem.items !== sortedData[i - 1].items
    ) {
      count = 1;

      for (let j = i + 1; j < sortedData.length; j++) {
        if (
          sortedData[j].sl_no === currentItem.sl_no &&
          sortedData[j].items === currentItem.items
        ) {
          count++;
        } else {
          break;
        }
      }

      groupedData.push({
        ...currentItem,
        rowSpan: count,
        isGroupStart: true,
      });
    } else {
      groupedData.push({
        ...currentItem,
        rowSpan: 0,
        isGroupStart: false,
      });
    }
  }

  return groupedData;
};

// ===============================================
// ANT DESIGN TABLE COLUMNS
// ===============================================

const columns = [
  {
    title: "SL No",
    dataIndex: "sl_no",
    key: "sl_no",
    align: "center" as const,

    onCell: (record: any) => ({
      rowSpan: record.rowSpan,
    }),

    width: 50,
    fixed: "left" as const,
  },

  {
    title: "Item",
    dataIndex: "items",
    key: "items",
    align: "center" as const,

    onCell: (record: any) => ({
      rowSpan: record.rowSpan,
    }),

    render: (text: any, record: any) =>
      record.rowSpan > 0 ? (
        <span className={styles.itemName}>{text}</span>
      ) : null,

    width: 120,
    fixed: "left" as const,
  },

  {
    title: "Brand",
    dataIndex: "brand",
    key: "brand",
    align: "center" as const,
    width: 130,
    fixed: "left" as const,

    render: (text: any) =>
      text ? <span className={styles.brandPill}>{text}</span> : "-",
  },

  {
    title: "Single",
    dataIndex: "single",
    key: "single",
    align: "center" as const,
    render: (v: any) => (
      <span className={`${styles.price} ${styles.priceMain}`}>
        {formatPrice(v)}
      </span>
    ),
    width: 70,
  },

  {
    title: "5+",
    dataIndex: "qty_5_plus",
    key: "qty_5_plus",
    align: "center" as const,
    render: renderPrice,
    width: 60,
  },

  {
    title: "10+",
    dataIndex: "qty_10_plus",
    key: "qty_10_plus",
    align: "center" as const,
    render: renderPrice,
    width: 60,
  },

  {
    title: "20+",
    dataIndex: "qty_20_plus",
    key: "qty_20_plus",
    align: "center" as const,
    render: renderPrice,
    width: 60,
  },

  {
    title: "50+",
    dataIndex: "qty_50_plus",
    key: "qty_50_plus",
    align: "center" as const,
    render: renderPrice,
    width: 60,
  },

  {
    title: "100+",
    dataIndex: "qty_100_plus",
    key: "qty_100_plus",
    align: "center" as const,
    render: renderPrice,
    width: 60,
  },

  {
    title: "GST",
    dataIndex: "gst",
    key: "gst",
    width: 70,
    align: "center" as const,
    render: (gst: any) => (
      <span className={styles.gstPill}>{formatGST(gst)}</span>
    ),
  },

  {
    title: "MRP",
    dataIndex: "mrp",
    key: "mrp",
    align: "center" as const,
    render: renderPrice,
    width: 70,
  },

  {
    title: "Warranty",
    dataIndex: "warranty",
    key: "warranty",
    align: "center" as const,
    render: (w: any) => w || "-",
    width: 60,
  },

  {
    title: "Image",
    dataIndex: "product_image",
    key: "product_image",
    align: "center" as const,

    render: (imageUrl: string) =>
      imageUrl ? (
        <Image
          src={imageUrl}
          alt="Product"
          style={{
            maxWidth: "60px",
            maxHeight: "60px",
            objectFit: "cover",
          }}
        />
      ) : (
        "-"
      ),

    width: 80,
  },
];

// ===============================================
// MOBILE LAYOUT
// Fits the screen with no horizontal scrolling:
// Item | Price card (100+, tap for all tiers) | GST | MRP | Warranty | Image
// ===============================================

// All price tiers, smallest quantity first.
const PRICE_TIERS = [
  { key: "single", label: "Single" },
  { key: "qty_5_plus", label: "5+" },
  { key: "qty_10_plus", label: "10+" },
  { key: "qty_20_plus", label: "20+" },
  { key: "qty_50_plus", label: "50+" },
  { key: "qty_100_plus", label: "100+" },
];

function MobilePriceCard({ record }: { record: any }) {
  const [open, setOpen] = useState(false);

  // Headline tier: 100+, or the next lower tier that has a price
  // (50+ → 20+ → 10+ → 5+ → Single). Falls back to 100+ ("-") if none do.
  const headline =
    [...PRICE_TIERS].reverse().find((t) => formatPrice(record[t.key]) !== "-") ??
    PRICE_TIERS[PRICE_TIERS.length - 1];
  const otherTiers = PRICE_TIERS.filter((t) => t.key !== headline.key);

  return (
    <button
      type="button"
      className={`${styles.priceCard} ${open ? styles.priceCardOpen : ""}`}
      onClick={() => setOpen((o) => !o)}
      aria-expanded={open}
    >
      <span className={styles.priceCardLabel}>
        {headline.label}
        <DownOutlined className={styles.priceCardChevron} />
      </span>
      <span className={styles.priceCardValue}>
        {formatPrice(record[headline.key])}
      </span>

      {open && (
        <span className={styles.priceCardList}>
          {otherTiers.map((tier) => (
            <span key={tier.key} className={styles.priceCardRow}>
              <span className={styles.priceCardTier}>{tier.label}</span>
              <span className={styles.price}>
                {formatPrice(record[tier.key])}
              </span>
            </span>
          ))}
          <span className={`${styles.priceCardRow} ${styles.priceCardExtra}`}>
            <span className={styles.priceCardTier}>Warranty</span>
            <span>{record.warranty || "-"}</span>
          </span>
        </span>
      )}
    </button>
  );
}

const desktopColumn = (key: string): any =>
  columns.find((c) => c.key === key);

const mobileColumns: any[] = [
  {
    title: "Item",
    dataIndex: "items",
    key: "items_mobile",
    width: "32%",
    render: (text: any, record: any) => (
      <div className={styles.mobileItemCell}>
        {record.isGroupStart && (
          <span className={styles.itemName}>
            {record.sl_no ? `${record.sl_no}. ` : ""}
            {text}
          </span>
        )}
        {record.brand ? (
          <span className={styles.brandPill}>{record.brand}</span>
        ) : (
          !record.isGroupStart && "-"
        )}
      </div>
    ),
  },
  {
    title: "Price",
    key: "price_mobile",
    align: "center" as const,
    width: "30%",
    render: (_: any, record: any) => <MobilePriceCard record={record} />,
  },
  { ...desktopColumn("gst"), width: "12%" },
  { ...desktopColumn("mrp"), width: "14%" },
  {
    ...desktopColumn("product_image"),
    title: "Img",
    width: "12%",
    render: (imageUrl: string) =>
      imageUrl ? (
        <Image
          src={imageUrl}
          alt="Product"
          rootClassName={styles.mobileThumb}
        />
      ) : (
        "-"
      ),
  },
];

// ===============================================
// CUSTOM HOOK:
// GROUP-AWARE PAGINATION
// ===============================================

const useGroupAwarePagination = (
  groupedData: any[],
  currentPage: number,
  pageSizeHint: number
) => {
  const [pageBoundaries, setPageBoundaries] = useState<
    { start: number; end: number }[]
  >([]);

  useEffect(() => {
    if (!groupedData || groupedData.length === 0) {
      setPageBoundaries([]);
      return;
    }

    const boundaries: { start: number; end: number }[] = [];

    let startIndex = 0;

    while (startIndex < groupedData.length) {
      let pageEnd = startIndex;

      const targetEndIndex = Math.min(
        startIndex + pageSizeHint,
        groupedData.length
      );

      while (pageEnd < targetEndIndex) {
        if (groupedData[pageEnd].isGroupStart) {
          const groupSize = groupedData[pageEnd].rowSpan;

          if (
            pageEnd + groupSize > targetEndIndex &&
            pageEnd > startIndex
          ) {
            break;
          }
        }

        pageEnd++;
      }

      if (
        pageEnd < groupedData.length &&
        !groupedData[pageEnd].isGroupStart
      ) {
        while (
          pageEnd < groupedData.length &&
          !groupedData[pageEnd].isGroupStart
        ) {
          pageEnd++;
        }
      }

      if (pageEnd === startIndex) {
        pageEnd = targetEndIndex;
      }

      boundaries.push({
        start: startIndex,
        end: pageEnd,
      });

      startIndex = pageEnd;
    }

    setPageBoundaries(boundaries);
  }, [groupedData, pageSizeHint]);

  const pageCount = pageBoundaries.length;

  const pageIndex = currentPage - 1;

  const currentBoundary = pageBoundaries[pageIndex];

  const currentData = useMemo(() => {
    if (!currentBoundary) {
      return [];
    }

    return groupedData.slice(
      currentBoundary.start,
      currentBoundary.end
    );
  }, [groupedData, currentBoundary]);

  return {
    currentData,
    pageCount,
  };
};

// ===============================================
// MAIN COMPONENT
// ===============================================

export default function Home() {
  const router = useRouter();
  const screens = Grid.useBreakpoint();
  const isMobile = screens.md === false;

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [loggedInUser, setLoggedInUser] = useState<any>(null);
  const [companyName, setCompanyName] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const loggingOutRef = useRef(false);

  const [currentPage, setCurrentPage] = useState(1);

  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  // ===============================================
  // FETCH LAST UPDATED (latest APPROVED price change)
  // ===============================================

  const fetchLastUpdated = useCallback(async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) return;

      const res = await fetch("/api/pricelist/last-updated", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!res.ok) return;

      const json = await res.json();
      setLastUpdated(json.lastUpdated ?? null);
    } catch (error) {
      console.error("Unable to load last updated time:", error);
    }
  }, []);

  // ===============================================
  // FETCH PRODUCTS
  // ===============================================

  const fetchProducts = useCallback(async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("sl_no", { ascending: true })
      .order("items", { ascending: true });

    if (error) {
      console.error("Error fetching products:", error);

      message.error("Failed to load products.");
    } else {
      setAllProducts(
        (data || []).map((item: any) => ({
          ...item,
          key: item.id,
        }))
      );
    }

    setLoading(false);
  }, []);

  // ===============================================
  // AUTOLOAD + REALTIME
  // ===============================================

  // useEffect(() => {
  //   fetchProducts();

  //   const channel = supabase
  //     .channel("realtime-products-customer-pricelist")
  //     .on(
  //       "postgres_changes",
  //       {
  //         event: "*",
  //         schema: "public",
  //         table: "products",
  //       },
  //       (payload) => {
  //         console.log(
  //           "Realtime product update:",
  //           payload
  //         );

  //         fetchProducts();
  //       }
  //     )
  //     .subscribe();

  //   return () => {
  //     supabase.removeChannel(channel);
  //   };
  // }, [fetchProducts]);


  useEffect(() => {
    if (checkingAuth) {
      return;
    }

    fetchProducts();
    fetchLastUpdated();

    const channel = supabase
      .channel("realtime-products-customer-pricelist")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "products",
        },
        (payload) => {
          console.log(
            "Realtime product update:",
            payload
          );

          fetchProducts();
          fetchLastUpdated();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchProducts, fetchLastUpdated, checkingAuth]);






  useEffect(() => {
  let alreadyEnded = false;

  const handleSessionEnded = async () => {
    // Manual Logout should create LOGOUT,
    // not SESSION_ENDED.
    if (loggingOutRef.current) {
      return;
    }

    if (alreadyEnded) {
      return;
    }

    alreadyEnded = true;

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        return;
      }

      await fetch("/api/customer/session-ended", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          reason: "browser_close",
        }),
        keepalive: true,
      });
    } catch (error) {
      console.error(
        "Unable to record SESSION_ENDED:",
        error
      );
    }
  };

  const handlePageHide = () => {
    handleSessionEnded();
  };

  window.addEventListener("pagehide", handlePageHide);

  return () => {
    window.removeEventListener("pagehide", handlePageHide);
  };
}, []);





  useEffect(() => {
    let mounted = true;

    const checkAuthentication = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace("/login");
        return;
      }

      // Only approved (invited) customers may view the price list
      const access = await resolveAccess(session);

      if (!mounted) return;

      if (access.kind === "admin") {
        router.replace("/admin");
        return;
      }

      if (access.kind === "denied") {
        await supabase.auth.signOut();
        router.replace("/login");
        return;
      }

      // Customer must accept the disclaimer before viewing prices
      if (!hasAcceptedDisclaimer(session.user.id)) {
        router.replace("/disclaimer");
        return;
      }

      setLoggedInUser(session.user);
      setCompanyName(access.customer.company_name || "");

      setCheckingAuth(false);
    };

    checkAuthentication();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) {
        router.replace("/login");
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [router]);








  // ===============================================
  // handleLogout
  // ===============================================




const handleLogout = async () => {
  try {
    loggingOutRef.current = true;
    setLoggingOut(true);

      await logCustomerActivity({
        actionType: "LOGOUT",
        details: {
          method: "manual",
        },
      });

      const { error } = await supabase.auth.signOut();

      if (error) {
        console.error("Logout error:", error);
        message.error("Unable to logout. Please try again.");
        setLoggingOut(false);
        return;
      }

      clearDisclaimerAcceptance();
      router.replace("/login");
    } catch (error) {
      console.error("Logout error:", error);
      message.error("Unable to logout. Please try again.");
      setLoggingOut(false);
    }
  };

  // ===============================================
  // FILTER PRODUCTS
  // ===============================================

  const allFilteredProducts = useMemo(
    () =>
      allProducts.filter(
        (product) =>
          !searchTerm ||
          (product.items &&
            product.items
              .toLowerCase()
              .includes(searchTerm.toLowerCase())) ||
          (product.brand &&
            product.brand
              .toLowerCase()
              .includes(searchTerm.toLowerCase()))
      ),
    [allProducts, searchTerm]
  );

  // ===============================================
  // GROUPED DATA
  // ===============================================

  const filteredAndGroupedData = useMemo(
    () =>
      getGroupedData(
        allFilteredProducts
      ),
    [allFilteredProducts]
  );

  // ===============================================
  // PAGINATION
  // ===============================================

  const {
    currentData: paginatedData,
    pageCount,
  } = useGroupAwarePagination(
    filteredAndGroupedData,
    currentPage,
    PAGE_SIZE_HINT
  );

  // ===============================================
  // SEARCH
  // ===============================================

  // const handleSearch = (value: string) => {
  //   setSearchTerm(value);
  //   setCurrentPage(1);
  // };




  // Last search term written to the activity log (avoids duplicates)
  const lastLoggedSearchRef = useRef("");

  const logSearch = useCallback(
    async (term: string) => {
      const cleanSearch = term.trim();

      if (cleanSearch.length < 2) return;
      if (cleanSearch.toLowerCase() === lastLoggedSearchRef.current) return;

      lastLoggedSearchRef.current = cleanSearch.toLowerCase();

      const lower = cleanSearch.toLowerCase();
      const matchingProducts = allProducts.filter(
        (product) =>
          (product.items &&
            product.items.toLowerCase().includes(lower)) ||
          (product.brand &&
            product.brand.toLowerCase().includes(lower))
      );

      await logCustomerActivity({
        actionType: "SEARCH",
        details: {
          search_term: cleanSearch,
          results_count: matchingProducts.length,
        },
      });
    },
    [allProducts]
  );

  // Enter key / search button
  const handleSearch = async (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
    await logSearch(value);
  };

  // Also record a search once the customer stops typing for 1.5 seconds
  useEffect(() => {
    const term = searchTerm.trim();

    if (!term) {
      lastLoggedSearchRef.current = "";
      return;
    }

    const timer = setTimeout(() => {
      logSearch(term);
    }, 1500);

    return () => clearTimeout(timer);
  }, [searchTerm, logSearch]);




  // ===============================================
  // PAGE CHANGE
  // ===============================================

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  // ===============================================
  // RANGE INFORMATION
  // ===============================================

  // While searching, show every matching row on one page.
  // With an empty search box, fall back to normal pagination.
  const isSearching = searchTerm.trim() !== "";

  const tableData = isSearching
    ? filteredAndGroupedData
    : paginatedData;

  const totalFilteredRows =
    filteredAndGroupedData.length;

  const currentPageDataSize =
    paginatedData.length;

  const startRange =
    currentPageDataSize > 0
      ? filteredAndGroupedData.indexOf(
        paginatedData[0]
      ) + 1
      : 0;

  const endRange =
    startRange > 0
      ? startRange +
      currentPageDataSize -
      1
      : 0;





  // ===============================================
  // BEFORE RENDER
  // ===============================================

  const companyInitials =
    (companyName || "EX")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "EX";

  const themeConfig = {
    token: {
      colorPrimary: "#2563eb",
      borderRadius: 10,
      fontFamily:
        'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    },
    components: {
      Table: {
        headerBg: "#f1f5f9",
        headerColor: "#475569",
        headerSplitColor: "transparent",
        borderColor: "#e8edf3",
        rowHoverBg: "#f5f9ff",
      },
    },
  };

  if (checkingAuth) {
    return (
      <div className={styles.loadingScreen}>
        <span className={styles.loadingSpinner} />
        Loading price list...
      </div>
    );
  }

  // ===============================================
  // RENDER
  // ===============================================

  return (
    <ConfigProvider theme={themeConfig}>
      <div className={styles.page}>
        {/* ================= TOP BAR ================= */}
        <header className={styles.topBar}>
          <div className={styles.topBarInner}>
            <div className={styles.brand}>
              <BrandLogo height={34} className={styles.topLogo} />
              <div className={styles.brandDivider} />
              <div className={styles.brandSub}>Customer Price List</div>
            </div>

            <div className={styles.userArea}>
              {companyName && (
                <div className={styles.userChip}>
                  <span className={styles.avatar}>{companyInitials}</span>
                  <span className={styles.userText}>
                    <span className={styles.userLabel}>Welcome</span>
                    <span className={styles.userName}>{companyName}</span>
                  </span>
                </div>
              )}

              <Button
                icon={<LogoutOutlined />}
                onClick={handleLogout}
                loading={loggingOut}
                className={styles.logoutButton}
              >
                <span className={styles.logoutText}>Logout</span>
              </Button>
            </div>
          </div>
        </header>

        <main className={styles.main}>
          {/* ================= HERO / TOOLBAR ================= */}
          <section className={styles.hero}>
            <div className={styles.heroText}>
              <h1 className={styles.heroTitle}>Product Price List</h1>
              <p className={styles.heroSub}>
                <span className={styles.liveDot} />
                Live prices · {allProducts.length} products
                {lastUpdated && (
                  <>
                    <span className={styles.heroDivider}>·</span>
                    <span className={styles.lastUpdated}>
                      Last updated:{" "}
                      <strong>
                        {new Date(lastUpdated).toLocaleString("en-IN", {
                          timeZone: "Asia/Kolkata",
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                          hour12: true,
                        })}
                      </strong>
                    </span>
                  </>
                )}
              </p>
            </div>

            <Input.Search
              className={styles.search}
              size="large"
              placeholder="Search by item or brand"
              allowClear
              enterButton={<SearchOutlined />}
              onSearch={handleSearch}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />
          </section>

          {/* ================= TABLE CARD ================= */}
          <section className={styles.tableCard}>
            <div className={styles.tableWrapper}>
              <Table
                className={`${styles.responsivePriceTable} ${
                  isMobile ? styles.mobileTable : ""
                }`}
                columns={isMobile ? mobileColumns : columns}
                rowClassName={(r: any) =>
                  isMobile && r.isGroupStart ? styles.groupStart : ""
                }
                dataSource={tableData}
                loading={loading}
                rowKey="id"
                pagination={false}
                bordered
                scroll={isMobile ? undefined : { x: "max-content" }}
                tableLayout={isMobile ? "fixed" : undefined}
                size="small"
                locale={{
                  emptyText: isSearching
                    ? `No products found for "${searchTerm.trim()}"`
                    : "No products available",
                }}
              />
            </div>

            {/* ================= FOOTER / PAGINATION ================= */}
            {totalFilteredRows > 0 && (
              <div className={styles.tableFooter}>
                <span className={styles.rangeText}>
                  {isSearching
                    ? `Showing all ${totalFilteredRows} matching items`
                    : `Showing ${startRange}–${endRange} of ${totalFilteredRows} items`}
                </span>

                {!isSearching && (
                  <Pagination
                    current={currentPage}
                    total={pageCount}
                    pageSize={1}
                    onChange={handlePageChange}
                    showSizeChanger={false}
                    size="small"
                  />
                )}
              </div>
            )}
          </section>

          <footer className={styles.pageFooter}>
            © {new Date().getFullYear()} EXOR Medical Systems · Confidential
            price list for authorised customers only
          </footer>
        </main>
      </div>
    </ConfigProvider>
  );
}
