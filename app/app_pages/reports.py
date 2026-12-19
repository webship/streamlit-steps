import time

import streamlit as st

st.title("Reports")

if st.button("Build the report"):
    with st.spinner("Building the report..."):
        time.sleep(3)
    st.success("The report is ready.")

if st.button("Check the link"):
    st.error("The data source did not answer.")

st.info("Reports use the same data as the Overview page.")

if st.button("Divide the totals"):
    totals = [0]
    st.write(100 / totals[0])
