import streamlit as st

from data import PRODUCTS

st.title("New order")

with st.form("order_form"):
    st.write("Fill in the order and send it.")
    customer = st.text_input("Customer")
    product = st.selectbox("Product", list(PRODUCTS["Product"]))
    amount = st.number_input("Amount", min_value=1, max_value=20, value=1)
    rush = st.checkbox("Rush order")
    sent = st.form_submit_button("Place order")

if sent:
    stock = int(PRODUCTS.loc[PRODUCTS["Product"] == product, "In stock"].iloc[0])
    if not customer.strip():
        st.error("Customer is required.")
    elif stock < amount:
        st.error(f"Only {stock} {product} in stock.")
    else:
        st.success(f"Order placed: {amount} x {product} for {customer.strip()}.")
        if rush:
            st.info("Rush order: it ships today.")
