import datetime

import streamlit as st

st.title("Widgets")
st.write("Each widget shows what it holds below it.")

name = st.text_input("Your name", placeholder="Type a name")
st.write(f"Name: {name or '(none)'}")

notes = st.text_area("Notes")
st.write(f"Notes length: {len(notes)}")

qty = st.number_input("Quantity", min_value=0, max_value=50, value=1, step=1)
st.write(f"Quantity: {qty}")

level = st.slider("Discount", min_value=0, max_value=30, value=5)
st.write(f"Discount: {level}%")

colour = st.selectbox("Colour", ["Red", "Green", "Blue"], index=0)
st.write(f"Colour: {colour}")

sizes = st.multiselect("Sizes", ["Small", "Medium", "Large", "Extra large"], default=["Medium"])
st.write(f"Sizes: {', '.join(sizes) if sizes else '(none)'}")

gift = st.checkbox("Gift wrap")
st.write(f"Gift wrap: {'yes' if gift else 'no'}")

express = st.toggle("Express delivery")
st.write(f"Express delivery: {'on' if express else 'off'}")

ship = st.radio("Shipping", ["Standard", "Next day", "Pick up"], horizontal=True)
st.write(f"Shipping: {ship}")

day = st.date_input("Delivery date", value=datetime.date(2026, 1, 15), format="YYYY-MM-DD")
st.write(f"Delivery date: {day.isoformat()}")

upload = st.file_uploader("Attach a file", type=["txt", "csv", "png"])
if upload is not None:
    st.success(f"Received {upload.name} ({upload.size} bytes)")

if st.button("Say hello"):
    st.info(f"Hello, {name or 'friend'}!")
