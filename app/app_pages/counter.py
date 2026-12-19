import streamlit as st

st.title("Visit counter")

if "count" not in st.session_state:
    st.session_state.count = 0

left, right = st.columns(2)
if left.button("Add one"):
    st.session_state.count += 1
if right.button("Reset"):
    st.session_state.count = 0

st.metric("Count", st.session_state.count)
st.write(f"The count is {st.session_state.count}.")
