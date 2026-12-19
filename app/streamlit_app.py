"""The test app of the step pack: a small sales desk with made-up data.

Every page starts from the same data on each visit (nothing is written to disk),
so a run of the suite leaves the app as it found it.
"""

import streamlit as st

st.set_page_config(page_title="Sales desk", layout="wide")

pages = [
    st.Page("app_pages/overview.py", title="Overview", default=True, url_path="overview"),
    st.Page("app_pages/widgets.py", title="Widgets", url_path="widgets"),
    st.Page("app_pages/orders.py", title="New order", url_path="new-order"),
    st.Page("app_pages/counter.py", title="Visit counter", url_path="visit-counter"),
    st.Page("app_pages/reports.py", title="Reports", url_path="reports"),
]

nav = st.navigation(pages)

with st.sidebar:
    st.header("Filters")
    st.selectbox("Region", ["All regions", "North", "South", "East", "West"], key="region")
    st.caption("The filter applies to the Overview page.")

nav.run()
