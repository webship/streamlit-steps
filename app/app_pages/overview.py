import streamlit as st

from data import MONTHS, PRODUCTS, sales_for

region = st.session_state.get("region", "All regions")
rows = sales_for(region)

st.title("Overview")
st.caption(f"Showing: {region}")

col1, col2, col3 = st.columns(3)
col1.metric("Orders", f"{int(rows['Orders'].sum())}", delta="+12%")
col2.metric("Revenue", f"${int(rows['Revenue'].sum()):,}", delta="+8%")
col3.metric("Returns", "3", delta="-2", delta_color="inverse")

by_month = rows.groupby("Month", sort=False)[["Orders", "Revenue"]].sum().reindex(MONTHS)

tab_chart, tab_data, tab_stock = st.tabs(["Charts", "Data", "Stock"])

with tab_chart:
    st.subheader("Revenue by month")
    st.line_chart(by_month["Revenue"])
    st.subheader("Orders by month")
    st.bar_chart(by_month["Orders"])

with tab_data:
    st.subheader("Sales")
    st.dataframe(rows.reset_index(drop=True), hide_index=True)

with tab_stock:
    st.subheader("Products")
    st.table(PRODUCTS.set_index("Product"))
    out = PRODUCTS[PRODUCTS["In stock"] == 0]
    if len(out):
        st.warning(f"Out of stock: {', '.join(out['Product'])}")

with st.expander("About this data"):
    st.write("The numbers are made up for the tests. They are the same on every visit.")
